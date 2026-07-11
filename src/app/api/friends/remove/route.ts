import { NextResponse } from "next/server";
import { db } from "@/db";
import { friends } from "@/db/schema";
import { eq, and, or } from "drizzle-orm";

export async function POST(request: Request) {
  try {
    const { userId, friendId } = await request.json();

    if (!userId || !friendId) {
      return NextResponse.json(
        { error: "userId and friendId required" },
        { status: 400 }
      );
    }

    // Remove from both directions
    await db
      .delete(friends)
      .where(
        or(
          and(eq(friends.userId, userId), eq(friends.friendId, friendId)),
          and(eq(friends.userId, friendId), eq(friends.friendId, userId))
        )
      );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Friend remove error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
