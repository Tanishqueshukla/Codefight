import { NextResponse } from "next/server";
import { getGame } from "@/lib/game-engine";

/**
 * Simulates bot opponent activity.
 * Called periodically from client when in bot mode.
 * Bot progressively resolves conflicts and eventually submits.
 */
export async function POST(request: Request) {
  try {
    const { gameId, botId, elapsedSeconds } = await request.json();
    
    if (!gameId || !botId) {
      return NextResponse.json(
        { error: "gameId and botId are required" },
        { status: 400 }
      );
    }
    
    const game = getGame(gameId);
    if (!game) {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }
    
    // Only process for the bot
    const isBot1 = game.player1.id === botId;
    const bot = isBot1 ? game.player1 : game.player2;
    
    if (bot.submitted || game.state !== "playing") {
      return NextResponse.json({ success: true });
    }
    
    // Simulate bot progress
    const progressPerSecond = game.difficulty === "easy" ? 0.03 : game.difficulty === "medium" ? 0.02 : 0.015;
    const targetProgress = Math.min(1, (elapsedSeconds || 0) * progressPerSecond + Math.random() * 0.05);
    bot.resolvedConflicts = Math.floor(targetProgress * game.totalConflicts);
    bot.lastUpdate = Date.now();
    
    // Bot submits when all conflicts resolved
    if (bot.resolvedConflicts >= game.totalConflicts && Math.random() > 0.5) {
      bot.submitted = true;
      bot.submissionTime = Date.now();
      
      // Check if human already submitted
      const human = isBot1 ? game.player2 : game.player1;
      if (human.submitted) {
        game.state = "finished";
        game.finishedAt = Date.now();
        game.winnerId = human.id; // First submission wins
      } else {
        // Bot wins!
        game.state = "finished";
        game.finishedAt = Date.now();
        game.winnerId = bot.id;
      }
    }
    
    return NextResponse.json({
      success: true,
      botProgress: bot.resolvedConflicts,
      botSubmitted: bot.submitted,
    });
  } catch (error) {
    console.error("Failed to tick bot:", error);
    return NextResponse.json(
      { error: "Failed to tick bot" },
      { status: 500 }
    );
  }
}
