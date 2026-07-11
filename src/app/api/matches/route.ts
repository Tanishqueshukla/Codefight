import { NextResponse } from "next/server";
import { db } from "@/db";
import { matches, users, snippets } from "@/db/schema";
import { eq, or } from "drizzle-orm";
import { getGame } from "@/lib/game-engine";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const matchId = searchParams.get("matchId");

    if (!matchId) {
      return NextResponse.json({ error: "matchId required" }, { status: 400 });
    }

    // Check in-memory first (active games)
    const activeGame = getGame(matchId);
    if (activeGame && activeGame.state !== "finished") {
      return NextResponse.json({
        active: true,
        redirectUrl: `/spectate/${matchId}`,
      });
    }

    // Fetch from DB
    const [match] = await db
      .select()
      .from(matches)
      .where(eq(matches.id, matchId))
      .limit(1);

    if (!match) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 });
    }

    // Fetch player details
    const [player1, player2, winner, snippet] = await Promise.all([
      db.select().from(users).where(eq(users.id, match.player1Id)).limit(1),
      db.select().from(users).where(eq(users.id, match.player2Id)).limit(1),
      match.winnerId
        ? db.select().from(users).where(eq(users.id, match.winnerId)).limit(1)
        : Promise.resolve([null]),
      match.snippetId
        ? db.select().from(snippets).where(eq(snippets.id, match.snippetId)).limit(1)
        : Promise.resolve([null]),
    ]);

    const duration =
      match.startedAt && match.finishedAt
        ? Math.floor((match.finishedAt.getTime() - match.startedAt.getTime()) / 1000)
        : 0;

    return NextResponse.json({
      id: match.id,
      state: match.state,
      difficulty: match.difficulty,
      snippetTitle: (snippet[0] as any)?.title || "Unknown",
      player1: player1[0]
        ? {
            id: player1[0].id,
            username: player1[0].username,
            elo: player1[0].elo,
            avatarUrl: player1[0].avatarUrl,
          }
        : null,
      player2: player2[0]
        ? {
            id: player2[0].id,
            username: player2[0].username,
            elo: player2[0].elo,
            avatarUrl: player2[0].avatarUrl,
          }
        : null,
      winner: winner[0]
        ? {
            id: winner[0].id,
            username: winner[0].username,
          }
        : null,
      duration,
      startedAt: match.startedAt,
      finishedAt: match.finishedAt,
    });
  } catch (error) {
    console.error("Match replay error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
