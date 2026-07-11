import { NextResponse } from "next/server";
import { db } from "@/db";
import { friends } from "@/db/schema";
import { eq, and } from "drizzle-orm";

export async function POST(request: Request) {
  try {
    const { userId, requesterId, action } = await request.json();

    if (!userId || !requesterId) {
      return NextResponse.json(
        { error: "userId and requesterId required" },
        { status: 400 }
      );
    }

    const [existing] = await db
      .select()
      .from(friends)
      .where(
        and(eq(friends.userId, requesterId), eq(friends.friendId, userId))
      )
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { error: "No pending request" },
        { status: 404 }
      );
    }

    if (existing.status !== "pending") {
      return NextResponse.json(
        { error: "Request not pending" },
        { status: 400 }
      );
    }

    if (action === "accept") {
      await db
        .update(friends)
        .set({ status: "accepted" })
        .where(
          and(eq(friends.userId, requesterId), eq(friends.friendId, userId))
        );

      return NextResponse.json({ success: true });
    }

    if (action === "decline") {
      await db
        .delete(friends)
        .where(
          and(eq(friends.userId, requesterId), eq(friends.friendId, userId))
        );

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Friend accept error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
