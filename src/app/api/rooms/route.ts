import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { createRoom, joinRoom, getRoom } from "@/lib/game-engine";

export async function POST(request: Request) {
  try {
    const { userId, action, roomCode, difficulty = "medium" } = await request.json();

    if (!userId) {
      return NextResponse.json({ error: "User ID required" }, { status: 400 });
    }

    if (action === "create") {
      const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      if (!user) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      const result = createRoom(userId, user.username, difficulty);
      return NextResponse.json({
        success: true,
        roomCode: result.roomCode,
        shareUrl: `/rooms/${result.roomCode}`,
      });
    }

    if (action === "join") {
      if (!roomCode) {
        return NextResponse.json({ error: "Room code required" }, { status: 400 });
      }

      const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      if (!user) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      const result = joinRoom(roomCode, userId, user.username, user.elo);
      if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        room: result.room,
      });
    }

    if (action === "status") {
      if (!roomCode) {
        return NextResponse.json({ error: "Room code required" }, { status: 400 });
      }

      const room = getRoom(roomCode);
      if (!room) {
        return NextResponse.json({ error: "Room not found" }, { status: 404 });
      }

      return NextResponse.json({ room });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Rooms error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
