import { NextResponse } from "next/server";
import { db } from "@/db";
import { friends } from "@/db/schema";
import { eq, and, or } from "drizzle-orm";

export async function POST(request: Request) {
  try {
    const { userId, targetUserId } = await request.json();

    if (!userId || !targetUserId) {
      return NextResponse.json(
        { error: "userId and targetUserId required" },
        { status: 400 }
      );
    }

    if (userId === targetUserId) {
      return NextResponse.json(
        { error: "Cannot friend yourself" },
        { status: 400 }
      );
    }

    // Check if already exists
    const existing = await db
      .select()
      .from(friends)
      .where(
        or(
          and(eq(friends.userId, userId), eq(friends.friendId, targetUserId)),
          and(eq(friends.userId, targetUserId), eq(friends.friendId, userId))
        )
      );

    if (existing.length > 0) {
      const relationship = existing[0];
      if (relationship.status === "accepted") {
        return NextResponse.json(
          { error: "Already friends" },
          { status: 409 }
        );
      }
      if (relationship.status === "pending") {
        if (relationship.userId === targetUserId) {
          // They sent us a request - accept it
          await db
            .update(friends)
            .set({ status: "accepted" })
            .where(
              and(
                eq(friends.userId, targetUserId),
                eq(friends.friendId, userId)
              )
            );
          return NextResponse.json({ success: true, status: "accepted" });
        }
        return NextResponse.json(
          { error: "Request already pending" },
          { status: 409 }
        );
      }
    }

    // Create new request
    await db.insert(friends).values({
      userId,
      friendId: targetUserId,
      status: "pending",
    });

    return NextResponse.json({ success: true, status: "pending" });
  } catch (error) {
    console.error("Friend request error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
