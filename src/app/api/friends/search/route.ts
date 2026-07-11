import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { sql, ilike } from "drizzle-orm";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q") || "";
    const userId = searchParams.get("userId") || "";

    if (query.length < 2) {
      return NextResponse.json({ users: [] });
    }

    const results = await db
      .select({
        id: users.id,
        username: users.username,
        avatarUrl: users.avatarUrl,
        elo: users.elo,
        level: users.level,
      })
      .from(users)
      .where(
        sql`${users.username} ILIKE ${"%" + query + "%"} AND ${users.id} != ${userId}`
      )
      .limit(20);

    return NextResponse.json({ users: results });
  } catch (error) {
    console.error("Friend search error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
