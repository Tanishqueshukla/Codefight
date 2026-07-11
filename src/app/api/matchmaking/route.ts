import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, snippets } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  joinMatchQueue,
  leaveMatchQueue,
  getQueueStatus,
  findMatchInQueue,
  clearQueue,
  createGame,
  PlayerState,
} from "@/lib/game-engine";
import { generateMergeConflict } from "@/lib/merge-conflict-engine";

export async function POST(request: Request) {
  try {
    const { userId, action, difficulty = "medium" } = await request.json();

    if (!userId) {
      return NextResponse.json({ error: "User ID required" }, { status: 400 });
    }

    if (action === "join") {
      const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      if (!user) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      joinMatchQueue(userId, user.username, user.elo);
      
      return NextResponse.json({
        success: true,
        queued: true,
        status: getQueueStatus(userId),
      });
    }

    if (action === "leave") {
      leaveMatchQueue(userId);
      return NextResponse.json({ success: true, queued: false });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Matchmaking error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "User ID required" }, { status: 400 });
    }

    // Check if matched
    const matchResult = findMatchInQueue(userId);

    if (matchResult.matched && matchResult.opponentId) {
      // Create the game
      const [player, opponent] = await Promise.all([
        db.select().from(users).where(eq(users.id, userId)).limit(1),
        db.select().from(users).where(eq(users.id, matchResult.opponentId)).limit(1),
      ]);

      if (!player[0] || !opponent[0]) {
        return NextResponse.json({ queued: true, matched: false });
      }

      // Get a snippet
      const allSnippets = await db.select().from(snippets).where(eq(snippets.difficulty, "medium"));
      const snippet = allSnippets[Math.floor(Math.random() * allSnippets.length)] || allSnippets[0];
      
      if (!snippet) {
        return NextResponse.json({ queued: true, matched: false, error: "No snippets" });
      }

      const conflictResult = generateMergeConflict(snippet.initialCode, "medium");

      const player1State: PlayerState = {
        id: player[0].id,
        username: player[0].username,
        elo: player[0].elo,
        currentCode: conflictResult.conflictedCode,
        cursorPosition: { lineNumber: 1, column: 1 },
        resolvedConflicts: 0,
        powerUpsUsed: [],
        submitted: false,
        lastUpdate: Date.now(),
      };

      const player2State: PlayerState = {
        id: opponent[0].id,
        username: opponent[0].username,
        elo: opponent[0].elo,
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
        difficulty: "medium",
        initialCode: snippet.initialCode,
        conflictedCode: conflictResult.conflictedCode,
        solutionCode: snippet.solutionCode,
        totalConflicts: conflictResult.conflicts.length,
        snippetId: snippet.id,
        snippetTitle: snippet.title,
        botMode: false,
        isPrivate: false,
      });

      // Clear both from queue
      clearQueue(userId);
      clearQueue(matchResult.opponentId);

      return NextResponse.json({
        queued: false,
        matched: true,
        gameId: game.id,
        opponentUsername: matchResult.opponentUsername,
      });
    }

    const status = getQueueStatus(userId);
    return NextResponse.json({
      queued: status.queued,
      matched: false,
      waitTime: status.waitTime,
      position: status.position,
    });
  } catch (error) {
    console.error("Matchmaking status error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
