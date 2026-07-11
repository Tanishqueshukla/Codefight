import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

/**
 * Simulates Twitch OAuth flow.
 * In production, this would redirect to:
 * https://id.twitch.tv/oauth2/authorize?client_id=...&redirect_uri=...&response_type=code&scope=chat:read+channel:moderate
 *
 * For demo, we auto-link with a generated Twitch username.
 */
export async function POST(request: Request) {
  try {
    const { userId, twitchUsername } = await request.json();

    if (!userId) {
      return NextResponse.json({ error: "userId required" }, { status: 400 });
    }

    const finalUsername = twitchUsername || `streamer_${Date.now().toString(36)}`;

    await db
      .update(users)
      .set({
        twitchId: `tw_${crypto.randomUUID().split("-")[0]}`,
        twitchUsername: finalUsername,
        twitchAccessToken: `mock_${crypto.randomUUID()}`,
        isStreamer: true,
      })
      .where(eq(users.id, userId));

    return NextResponse.json({
      success: true,
      twitchUsername: finalUsername,
      streamUrl: `https://twitch.tv/${finalUsername}`,
      chatUrl: `https://twitch.tv/popout/${finalUsername}/chat`,
    });
  } catch (error) {
    console.error("Twitch link error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { userId } = await request.json();

    if (!userId) {
      return NextResponse.json({ error: "userId required" }, { status: 400 });
    }

    await db
      .update(users)
      .set({
        twitchId: null,
        twitchUsername: null,
        twitchAccessToken: null,
        isStreamer: false,
      })
      .where(eq(users.id, userId));

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
