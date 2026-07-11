import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, friends } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { sendChallenge } from "@/lib/game-engine";

export async function POST(request: Request) {
  try {
    const { fromUserId, toUserId, difficulty = "medium" } = await request.json();

    if (!fromUserId || !toUserId) {
      return NextResponse.json(
        { error: "fromUserId and toUserId required" },
        { status: 400 }
      );
    }

    if (fromUserId === toUserId) {
      return NextResponse.json(
        { error: "Cannot challenge yourself" },
        { status: 400 }
      );
    }

    // Verify both users exist and are friends
    const [fromUser, toUser] = await Promise.all([
      db.select().from(users).where(eq(users.id, fromUserId)).limit(1),
      db.select().from(users).where(eq(users.id, toUserId)).limit(1),
    ]);

    if (!fromUser[0]) {
      return NextResponse.json({ error: "Sender not found" }, { status: 404 });
    }
    if (!toUser[0]) {
      return NextResponse.json({ error: "Recipient not found" }, { status: 404 });
    }

    // Check friendship (optional - allow anyone to challenge)
    // For now, allow any user to challenge any user

    const challenge = sendChallenge(
      fromUserId,
      fromUser[0].username,
      toUserId,
      toUser[0].username,
      difficulty
    );

    return NextResponse.json({
      success: true,
      challenge: {
        id: challenge.id,
        fromUsername: fromUser[0].username,
        toUsername: toUser[0].username,
        difficulty: challenge.difficulty,
        expiresAt: challenge.expiresAt,
      },
    });
  } catch (error) {
    console.error("Challenge send error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
