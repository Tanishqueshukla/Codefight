import { NextResponse } from "next/server";
import { getGame } from "@/lib/game-engine";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const gameId = searchParams.get("gameId");
    const includeCode = searchParams.get("includeCode") === "true";
    
    if (!gameId) {
      return NextResponse.json(
        { error: "Game ID is required" },
        { status: 400 }
      );
    }
    
    const game = getGame(gameId);
    
    if (!game) {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }
    
    // Return game state (excluding sensitive data)
    const response: any = {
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
      isPrivate: game.isPrivate,
      roomCode: game.roomCode,
      player1: {
        id: game.player1.id,
        username: game.player1.username,
        elo: game.player1.elo,
        resolvedConflicts: game.player1.resolvedConflicts,
        submitted: game.player1.submitted,
        powerUpsUsed: game.player1.powerUpsUsed,
        cursorPosition: game.player1.cursorPosition,
      },
      player2: {
        id: game.player2.id,
        username: game.player2.username,
        elo: game.player2.elo,
        resolvedConflicts: game.player2.resolvedConflicts,
        submitted: game.player2.submitted,
        powerUpsUsed: game.player2.powerUpsUsed,
        cursorPosition: game.player2.cursorPosition,
      },
      powerUpEffects: game.powerUpEffects.filter(e => Date.now() < e.expiresAt),
    };
    
    if (includeCode) {
      response.conflictedCode = game.conflictedCode;
    }
    
    return NextResponse.json(response);
  } catch (error) {
    console.error("Failed to get game state:", error);
    return NextResponse.json(
      { error: "Failed to get game state" },
      { status: 500 }
    );
  }
}
