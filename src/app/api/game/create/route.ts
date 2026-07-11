import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, snippets } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  createGame,
  PlayerState,
  startGameManually,
  setRoomGame,
  markChallengeStarted,
} from "@/lib/game-engine";
import { generateMergeConflict } from "@/lib/merge-conflict-engine";

async function fetchUser(userId: string) {
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return user;
}

async function fetchBotPlayer(playerElo: number) {
  return {
    id: `bot-${crypto.randomUUID()}`,
    username: "GitBot",
    elo: playerElo,
    isOnline: true,
  };
}

async function fetchSnippet(difficulty: "easy" | "medium" | "hard") {
  const allSnippets = await db
    .select()
    .from(snippets)
    .where(eq(snippets.difficulty, difficulty));

  if (allSnippets.length === 0) {
    // Fallback to any snippet
    const fallback = await db.select().from(snippets).limit(1);
    return fallback[0] || null;
  }
  return allSnippets[Math.floor(Math.random() * allSnippets.length)];
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      userId,
      opponentId,
      difficulty = "medium",
      botMode = false,
      roomCode,
      challengeId,
      autoStart = true,
    } = body;

    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 });
    }

    const player = await fetchUser(userId);
    if (!player) {
      return NextResponse.json({ error: "Player not found" }, { status: 404 });
    }

    // Get opponent
    let opponent;
    let isBot = botMode;

    if (opponentId) {
      opponent = await fetchUser(opponentId);
      if (!opponent) {
        return NextResponse.json({ error: "Opponent not found" }, { status: 404 });
      }
    } else if (botMode) {
      opponent = await fetchBotPlayer(player.elo);
    } else {
      return NextResponse.json(
        { error: "opponentId required for PvP or set botMode=true" },
        { status: 400 }
      );
    }

    // Get snippet
    const snippet = await fetchSnippet(difficulty);
    if (!snippet) {
      return NextResponse.json({ error: "No snippets available" }, { status: 404 });
    }

    // Generate conflicts
    const conflictResult = generateMergeConflict(snippet.initialCode, difficulty);

    // Create player states
    const player1State: PlayerState = {
      id: player.id,
      username: player.username,
      elo: player.elo,
      currentCode: conflictResult.conflictedCode,
      cursorPosition: { lineNumber: 1, column: 1 },
      resolvedConflicts: 0,
      powerUpsUsed: [],
      submitted: false,
      lastUpdate: Date.now(),
    };

    const player2State: PlayerState = {
      id: opponent.id,
      username: opponent.username,
      elo: opponent.elo,
      currentCode: conflictResult.conflictedCode,
      cursorPosition: { lineNumber: 1, column: 1 },
      resolvedConflicts: 0,
      powerUpsUsed: [],
      submitted: false,
      lastUpdate: Date.now(),
    };

    const game = createGame({
      player1: player1State,
      player2: player2State,
      difficulty,
      initialCode: snippet.initialCode,
      conflictedCode: conflictResult.conflictedCode,
      solutionCode: snippet.solutionCode,
      totalConflicts: conflictResult.conflicts.length,
      snippetId: snippet.id,
      snippetTitle: snippet.title,
      botMode: isBot,
      isPrivate: !!roomCode,
      roomCode,
      challengerId: challengeId ? body.fromUserId : undefined,
      autoStart,
    });

    if (roomCode) {
      setRoomGame(roomCode, game.id);
    }

    if (challengeId) {
      markChallengeStarted(challengeId, game.id);
    }

    return NextResponse.json({
      gameId: game.id,
      state: game.state,
      snippet: {
        id: snippet.id,
        title: snippet.title,
        description: snippet.description,
        language: snippet.language,
      },
      conflictedCode: conflictResult.conflictedCode,
      totalConflicts: conflictResult.conflicts.length,
      timerDuration: game.timerDuration,
      botMode: isBot,
      isPrivate: !!roomCode,
      roomCode: roomCode || null,
      player1: {
        id: player.id,
        username: player.username,
        elo: player.elo,
      },
      player2: {
        id: opponent.id,
        username: opponent.username,
        elo: opponent.elo,
      },
    });
  } catch (error) {
    console.error("Failed to create game:", error);
    return NextResponse.json({ error: "Failed to create game" }, { status: 500 });
  }
}
