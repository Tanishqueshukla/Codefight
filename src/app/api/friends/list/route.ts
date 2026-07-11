import { NextResponse } from "next/server";
import { db } from "@/db";
import { friends, users } from "@/db/schema";
import { eq, and, or } from "drizzle-orm";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "User ID required" }, { status: 400 });
    }

    // Get accepted friends
    const accepted = await db
      .select({
        userId: friends.userId,
        friendId: friends.friendId,
        status: friends.status,
      })
      .from(friends)
      .where(
        and(
          or(eq(friends.userId, userId), eq(friends.friendId, userId)),
          eq(friends.status, "accepted")
        )
      );

    const friendIds = accepted.map((f) =>
      f.userId === userId ? f.friendId : f.userId
    );

    let friendDetails: any[] = [];
    if (friendIds.length > 0) {
      const allUsers = await db.select().from(users);
      friendDetails = allUsers.filter((u) => friendIds.includes(u.id));
    }

    // Get incoming requests
    const incoming = await db
      .select({
        userId: friends.userId,
        friendId: friends.friendId,
        createdAt: friends.createdAt,
      })
      .from(friends)
      .where(and(eq(friends.friendId, userId), eq(friends.status, "pending")));

    const incomingIds = incoming.map((f) => f.userId);
    let incomingUsers: any[] = [];
    if (incomingIds.length > 0) {
      const allUsers = await db.select().from(users);
      incomingUsers = allUsers.filter((u) => incomingIds.includes(u.id));
    }

    // Get outgoing requests
    const outgoing = await db
      .select()
      .from(friends)
      .where(and(eq(friends.userId, userId), eq(friends.status, "pending")));

    const outgoingIds = outgoing.map((f) => f.friendId);

    return NextResponse.json({
      friends: friendDetails.map((u) => ({
        id: u.id,
        username: u.username,
        avatarUrl: u.avatarUrl,
        elo: u.elo,
        level: u.level,
        wins: u.wins,
        losses: u.losses,
        isOnline: u.isOnline,
      })),
      incomingRequests: incomingUsers.map((u) => ({
        id: u.id,
        username: u.username,
        avatarUrl: u.avatarUrl,
        elo: u.elo,
      })),
      outgoingRequestIds: outgoingIds,
    });
  } catch (error) {
    console.error("Friends list error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
