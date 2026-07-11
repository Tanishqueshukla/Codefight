import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, snippets } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  acceptChallenge,
  declineChallenge,
  createGame,
  PlayerState,
} from "@/lib/game-engine";
import { generateMergeConflict } from "@/lib/merge-conflict-engine";

export async function POST(request: Request) {
  try {
    const { userId, challengeId, action } = await request.json();

    if (!userId || !challengeId) {
      return NextResponse.json(
        { error: "userId and challengeId required" },
        { status: 400 }
      );
    }

    if (action === "decline") {
      const result = declineChallenge(challengeId, userId);
      if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }
      return NextResponse.json({ success: true });
    }

    if (action === "accept") {
      const result = acceptChallenge(challengeId, userId);
      if (!result.success || !result.challenge) {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }

      const challenge = result.challenge;

      // Create the game
      const [player, opponent] = await Promise.all([
        db.select().from(users).where(eq(users.id, userId)).limit(1),
        db.select().from(users).where(eq(users.id, challenge.fromUserId)).limit(1),
      ]);

      if (!player[0] || !opponent[0]) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      // Get snippet
      const allSnippets = await db
        .select()
        .from(snippets)
        .where(eq(snippets.difficulty, challenge.difficulty));

      if (allSnippets.length === 0) {
        return NextResponse.json(
          { error: "No snippets available" },
          { status: 404 }
        );
      }

      const snippet = allSnippets[Math.floor(Math.random() * allSnippets.length)];
      const conflictResult = generateMergeConflict(snippet.initialCode, challenge.difficulty);

      // Opponent is player1 (they sent the challenge), accepter is player2
      const player1State: PlayerState = {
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

      const player2State: PlayerState = {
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

      const game = createGame({
        player1: player1State,
        player2: player2State,
        difficulty: challenge.difficulty,
        initialCode: snippet.initialCode,
        conflictedCode: conflictResult.conflictedCode,
        solutionCode: snippet.solutionCode,
        totalConflicts: conflictResult.conflicts.length,
        snippetId: snippet.id,
        snippetTitle: snippet.title,
        botMode: false,
        isPrivate: false,
        challengerId: challenge.fromUserId,
      });

      return NextResponse.json({
        success: true,
        gameId: game.id,
        opponentUsername: challenge.fromUsername,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Challenge accept error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
