import { NextResponse } from "next/server";
import { getIncomingChallenges, getOutgoingChallenges } from "@/lib/game-engine";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const direction = searchParams.get("direction") || "incoming";

    if (!userId) {
      return NextResponse.json({ error: "User ID required" }, { status: 400 });
    }

    if (direction === "incoming") {
      const challenges = getIncomingChallenges(userId);
      return NextResponse.json({ challenges });
    }

    if (direction === "outgoing") {
      const challenges = getOutgoingChallenges(userId);
      return NextResponse.json({ challenges });
    }

    return NextResponse.json({ error: "Invalid direction" }, { status: 400 });
  } catch (error) {
    console.error("Challenges list error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
