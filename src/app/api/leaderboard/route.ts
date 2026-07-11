import { db } from "@/db";
import { users } from "@/db/schema";
import { desc, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const leaderboard = await db
      .select({
        id: users.id,
        username: users.username,
        avatarUrl: users.avatarUrl,
        elo: users.elo,
        wins: users.wins,
        losses: users.losses,
        winStreak: users.winStreak,
        level: users.level,
        xp: users.xp,
      })
      .from(users)
      .orderBy(desc(users.elo))
      .limit(100);

    const ranked = leaderboard.map((user, index) => ({
      rank: index + 1,
      ...user,
      winRate: user.wins + user.losses > 0
        ? Math.round((user.wins / (user.wins + user.losses)) * 100)
        : 0,
    }));

    return NextResponse.json({ leaderboard: ranked });
  } catch (error) {
    console.error("Leaderboard error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
