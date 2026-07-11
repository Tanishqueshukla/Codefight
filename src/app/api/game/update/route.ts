import { NextResponse } from "next/server";
import { updateCode } from "@/lib/game-engine";

export async function POST(request: Request) {
  try {
    const { gameId, playerId, code, cursor } = await request.json();
    
    if (!gameId || !playerId || !code) {
      return NextResponse.json(
        { error: "gameId, playerId, and code are required" },
        { status: 400 }
      );
    }
    
    updateCode(gameId, playerId, code, cursor || { lineNumber: 1, column: 1 });
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to update code:", error);
    return NextResponse.json(
      { error: "Failed to update code" },
      { status: 500 }
    );
  }
}
