import { NextResponse } from "next/server";
import { getGame, activatePowerUp } from "@/lib/game-engine";
import { db } from "@/db";
import { chatVotes } from "@/db/schema";

// In-memory vote tally (per match)
interface VoteTally {
  [powerUpType: string]: {
    [targetPlayerId: string]: {
      count: number;
      voters: Set<string>;
    };
  };
}

const voteTallies = new Map<string, VoteTally>();
const voteWindows = new Map<string, NodeJS.Timeout>();

// Cooldown per viewer (viewer -> last vote time)
const viewerCooldowns = new Map<string, number>();
const VIEWER_COOLDOWN_MS = 30000; // 30 seconds between votes

export async function POST(request: Request) {
  try {
    const { matchId, viewerName, powerUpType, targetPlayerId } = await request.json();

    if (!matchId || !viewerName || !powerUpType || !targetPlayerId) {
      return NextResponse.json(
        { error: "matchId, viewerName, powerUpType, targetPlayerId required" },
        { status: 400 }
      );
    }

    const validPowerUps = ["auto-resolve", "blame", "nuke", "force-push", "rebase", "stash"];
    if (!validPowerUps.includes(powerUpType)) {
      return NextResponse.json({ error: "Invalid power-up" }, { status: 400 });
    }

    const game = getGame(matchId);
    if (!game) {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }

    if (game.state !== "playing") {
      return NextResponse.json({ error: "Game not in playing state" }, { status: 400 });
    }

    // Check viewer cooldown
    const cooldownKey = `${viewerName}:${matchId}`;
    const lastVote = viewerCooldowns.get(cooldownKey);
    if (lastVote && Date.now() - lastVote < VIEWER_COOLDOWN_MS) {
      const remaining = Math.ceil((VIEWER_COOLDOWN_MS - (Date.now() - lastVote)) / 1000);
      return NextResponse.json(
        { error: `Vote cooldown: ${remaining}s` },
        { status: 429 }
      );
    }

    // Get or create tally for this match
    let tally = voteTallies.get(matchId);
    if (!tally) {
      tally = {};
      voteTallies.set(matchId, tally);
    }

    if (!tally[powerUpType]) tally[powerUpType] = {};
    if (!tally[powerUpType][targetPlayerId]) {
      tally[powerUpType][targetPlayerId] = { count: 0, voters: new Set() };
    }

    // Prevent double-voting same combo
    if (tally[powerUpType][targetPlayerId].voters.has(viewerName)) {
      return NextResponse.json({ error: "Already voted" }, { status: 409 });
    }

    tally[powerUpType][targetPlayerId].count += 1;
    tally[powerUpType][targetPlayerId].voters.add(viewerName);

    viewerCooldowns.set(cooldownKey, Date.now());

    // Persist vote (async)
    db.insert(chatVotes)
      .values({
        matchId,
        viewerName,
        powerUpType,
        targetPlayerId,
      })
      .catch(() => {});

    // Check if threshold reached (5 votes triggers power-up)
    const VOTE_THRESHOLD = 5;
    if (tally[powerUpType][targetPlayerId].count >= VOTE_THRESHOLD) {
      // Find who to apply it for (the target player benefits, or the target player is targeted)
      const result = activatePowerUp(matchId, targetPlayerId, powerUpType);
      
      // Reset tally for this combo
      tally[powerUpType][targetPlayerId].count = 0;
      tally[powerUpType][targetPlayerId].voters.clear();

      return NextResponse.json({
        success: true,
        triggered: true,
        result,
      });
    }

    return NextResponse.json({
      success: true,
      triggered: false,
      votes: tally[powerUpType][targetPlayerId].count,
      threshold: VOTE_THRESHOLD,
    });
  } catch (error) {
    console.error("Chat vote error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const matchId = searchParams.get("matchId");

    if (!matchId) {
      return NextResponse.json({ error: "matchId required" }, { status: 400 });
    }

    const tally = voteTallies.get(matchId);
    if (!tally) {
      return NextResponse.json({ votes: [] });
    }

    // Format for display
    const votes = Object.entries(tally).flatMap(([powerUpType, targets]) =>
      Object.entries(targets).map(([targetPlayerId, data]) => ({
        powerUpType,
        targetPlayerId,
        count: data.count,
      }))
    );

    return NextResponse.json({ votes });
  } catch (error) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
