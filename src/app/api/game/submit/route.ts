import { NextResponse } from "next/server";
import { submitSolution } from "@/lib/game-engine";

export async function POST(request: Request) {
  try {
    const { gameId, playerId, code } = await request.json();
    
    if (!gameId || !playerId || !code) {
      return NextResponse.json(
        { error: "gameId, playerId, and code are required" },
        { status: 400 }
      );
    }
    
    const result = submitSolution(gameId, playerId, code);
    
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to submit solution:", error);
    return NextResponse.json(
      { error: "Failed to submit solution" },
      { status: 500 }
    );
  }
}
