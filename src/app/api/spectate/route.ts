import { NextResponse } from "next/server";
import { getGame } from "@/lib/game-engine";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const gameId = searchParams.get("gameId");

    if (!gameId) {
      return NextResponse.json({ error: "gameId required" }, { status: 400 });
    }

    const game = getGame(gameId);
    if (!game) {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }

    // Public spectator data (includes both players' current code)
    return NextResponse.json({
      id: game.id,
      state: game.state,
      difficulty: game.difficulty,
      snippetTitle: game.snippetTitle,
      timerDuration: game.timerDuration,
      startedAt: game.startedAt,
      finishedAt: game.finishedAt,
      winnerId: game.winnerId,
      totalConflicts: game.totalConflicts,
      botMode: game.botMode,
      conflictedCode: game.conflictedCode,
      initialCode: game.initialCode,
      solutionCode: game.state === "finished" ? game.solutionCode : undefined,
      player1: {
        id: game.player1.id,
        username: game.player1.username,
        elo: game.player1.elo,
        currentCode: game.player1.currentCode,
        cursorPosition: game.player1.cursorPosition,
        resolvedConflicts: game.player1.resolvedConflicts,
        submitted: game.player1.submitted,
        powerUpsUsed: game.player1.powerUpsUsed,
      },
      player2: {
        id: game.player2.id,
        username: game.player2.username,
        elo: game.player2.elo,
        currentCode: game.player2.currentCode,
        cursorPosition: game.player2.cursorPosition,
        resolvedConflicts: game.player2.resolvedConflicts,
        submitted: game.player2.submitted,
        powerUpsUsed: game.player2.powerUpsUsed,
      },
      powerUpEffects: game.powerUpEffects.filter((e) => Date.now() < e.expiresAt),
      spectatorCount: getSpectatorCount(gameId),
    });
  } catch (error) {
    console.error("Spectate API error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

// Simple spectator count tracker
const spectatorCounts = new Map<string, number>();

export function getSpectatorCount(gameId: string): number {
  return spectatorCounts.get(gameId) || 0;
}

export function incrementSpectators(gameId: string) {
  const current = spectatorCounts.get(gameId) || 0;
  spectatorCounts.set(gameId, current + 1);
  return current + 1;
}

export function decrementSpectators(gameId: string) {
  const current = spectatorCounts.get(gameId) || 0;
  spectatorCounts.set(gameId, Math.max(0, current - 1));
}
