import { NextResponse } from "next/server";
import { db } from "@/db";
import { matches, users, snippets } from "@/db/schema";
import { eq, or, desc } from "drizzle-orm";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const username = searchParams.get("username");
    const userId = searchParams.get("userId");
    const type = searchParams.get("type") || "profile";

    // Get user
    let user;
    if (userId) {
      [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    } else if (username) {
      [user] = await db
        .select()
        .from(users)
        .where(eq(users.username, username))
        .limit(1);
    }

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const safeUser = {
      id: user.id,
      username: user.username,
      avatarUrl: user.avatarUrl,
      elo: user.elo,
      level: user.level,
      xp: user.xp,
      wins: user.wins,
      losses: user.losses,
      winStreak: user.winStreak,
      isOnline: user.isOnline,
      createdAt: user.createdAt,
    };

    if (type === "profile") {
      // Get match history
      const userMatches = await db
        .select()
        .from(matches)
        .where(or(eq(matches.player1Id, user.id), eq(matches.player2Id, user.id)))
        .orderBy(desc(matches.createdAt))
        .limit(20);

      // Get snippet details for each match
      const matchesWithDetails = await Promise.all(
        userMatches.map(async (m) => {
          const [snippet] = m.snippetId
            ? await db.select().from(snippets).where(eq(snippets.id, m.snippetId)).limit(1)
            : [null];

          const opponentId = m.player1Id === user.id ? m.player2Id : m.player1Id;
          const [opponent] = await db
            .select()
            .from(users)
            .where(eq(users.id, opponentId))
            .limit(1);

          return {
            id: m.id,
            opponentUsername: opponent?.username || "Unknown",
            opponentElo: opponent?.elo || 0,
            snippetTitle: (snippet as any)?.title || "Unknown Challenge",
            difficulty: m.difficulty,
            won: m.winnerId === user.id,
            draw: !m.winnerId,
            startedAt: m.startedAt,
            finishedAt: m.finishedAt,
            duration: m.startedAt && m.finishedAt
              ? Math.floor((m.finishedAt.getTime() - m.startedAt.getTime()) / 1000)
              : 0,
          };
        })
      );

      return NextResponse.json({
        user: safeUser,
        matchHistory: matchesWithDetails,
        stats: {
          totalGames: user.wins + user.losses,
          winRate: user.wins + user.losses > 0
            ? Math.round((user.wins / (user.wins + user.losses)) * 100)
            : 0,
          avgGameDuration: matchesWithDetails.length > 0
            ? Math.round(
                matchesWithDetails.reduce((acc, m) => acc + m.duration, 0) /
                  matchesWithDetails.length
              )
            : 0,
        },
      });
    }

    return NextResponse.json({ user: safeUser });
  } catch (error) {
    console.error("Player API error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
