import { NextResponse } from "next/server";
import { activatePowerUp } from "@/lib/game-engine";

export async function POST(request: Request) {
  try {
    const { gameId, playerId, powerUpType } = await request.json();
    
    if (!gameId || !playerId || !powerUpType) {
      return NextResponse.json(
        { error: "gameId, playerId, and powerUpType are required" },
        { status: 400 }
      );
    }
    
    const validPowerUps = ["auto-resolve", "blame", "nuke", "force-push", "rebase", "stash"];
    if (!validPowerUps.includes(powerUpType)) {
      return NextResponse.json({ error: "Invalid power-up type" }, { status: 400 });
    }
    
    const result = activatePowerUp(gameId, playerId, powerUpType);
    
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to activate power-up:", error);
    return NextResponse.json(
      { error: "Failed to activate power-up" },
      { status: 500 }
    );
  }
}
