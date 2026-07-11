"use client";

import { GameState } from "@/hooks/use-game-state";
import { useEffect, useState } from "react";

interface GameHeaderProps {
  game: GameState;
  currentUserId: string;
}

export default function GameHeader({ game, currentUserId }: GameHeaderProps) {
  const [remainingSeconds, setRemainingSeconds] = useState(game.timerDuration);

  useEffect(() => {
    if (game.state !== "playing" || !game.startedAt) return;

    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - game.startedAt!) / 1000);
      const remaining = Math.max(0, game.timerDuration - elapsed);
      setRemainingSeconds(remaining);
    }, 100);

    return () => clearInterval(timer);
  }, [game.state, game.startedAt, game.timerDuration]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const isPlayer1Me = game.player1.id === currentUserId;
  const me = isPlayer1Me ? game.player1 : game.player2;
  const opponent = isPlayer1Me ? game.player2 : game.player1;

  const myProgress = Math.min(100, (me.resolvedConflicts / game.totalConflicts) * 100);
  const opponentProgress = Math.min(100, (opponent.resolvedConflicts / game.totalConflicts) * 100);

  const isLowTime = remainingSeconds <= 30;
  const isCriticalTime = remainingSeconds <= 10;

  return (
    <div className="border-b border-slate-800 bg-slate-950/50 backdrop-blur-sm">
      {/* State Banner */}
      {game.state !== "playing" && game.state !== "finished" && (
        <div className="border-b border-slate-800 bg-arena-900/30 py-2 text-center">
          <p className="text-sm font-semibold text-arena-400">
            {game.state === "waiting" && "⏳ Waiting for players..."}
            {game.state === "countdown" && "🎮 Get Ready!"}
            {game.state === "timeout" && "⏰ Time's up!"}
          </p>
        </div>
      )}

      <div className="flex items-center justify-between px-6 py-3">
        {/* You */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-arena-700 font-bold text-arena-200 ring-2 ring-arena-500/30">
            {me.username[0].toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-semibold text-white">
                {me.username}
              </span>
              <span className="rounded bg-arena-800/50 px-2 py-0.5 text-[10px] text-arena-300">
                YOU
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-xs text-slate-500">{me.elo} ELO</span>
              <span className="text-xs text-slate-700">•</span>
              <span className="text-xs text-arena-400">
                {me.resolvedConflicts}/{game.totalConflicts} resolved
              </span>
            </div>
            {/* Progress bar */}
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-arena-500 transition-all duration-300"
                style={{ width: `${myProgress}%` }}
              />
            </div>
            {me.submitted && (
              <p className="mt-1 text-xs font-semibold text-git-400">✓ Submitted!</p>
            )}
          </div>
        </div>

        {/* Timer */}
        <div className="flex flex-col items-center px-8">
          <div
            className={`font-mono text-3xl font-black tabular-nums transition-colors ${
              isCriticalTime
                ? "text-glow-red text-battle-400"
                : isLowTime
                  ? "text-git-400"
                  : "text-white"
            }`}
          >
            {formatTime(remainingSeconds)}
          </div>
          <div className="text-[10px] uppercase tracking-wider text-slate-600">
            {game.state === "playing" ? "remaining" : game.state}
          </div>
        </div>

        {/* Opponent */}
        <div className="flex min-w-0 flex-1 items-center justify-end gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-end gap-2">
              <span className="truncate text-right text-sm font-semibold text-white">
                {opponent.username}
              </span>
              {game.botMode && (
                <span className="rounded bg-battle-800/50 px-2 py-0.5 text-[10px] text-battle-300">
                  BOT
                </span>
              )}
            </div>
            <div className="mt-1 flex items-center justify-end gap-2">
              <span className="text-xs text-battle-400">
                {opponent.resolvedConflicts}/{game.totalConflicts} resolved
              </span>
              <span className="text-xs text-slate-700">•</span>
              <span className="text-xs text-slate-500">{opponent.elo} ELO</span>
            </div>
            {/* Progress bar */}
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-battle-500 transition-all duration-300"
                style={{ width: `${opponentProgress}%` }}
              />
            </div>
            {opponent.submitted && (
              <p className="mt-1 text-right text-xs font-semibold text-battle-400">
                ⚠️ Submitted!
              </p>
            )}
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-battle-700 font-bold text-battle-200 ring-2 ring-battle-500/30">
            {opponent.username[0].toUpperCase()}
          </div>
        </div>
      </div>

      {/* Info bar */}
      <div className="flex items-center justify-between border-t border-slate-800/50 px-6 py-1.5 text-xs text-slate-500">
        <span>
          📝 <span className="font-semibold text-slate-400">{game.snippetTitle}</span>
        </span>
        <div className="flex items-center gap-4">
          <span>
            Difficulty:{" "}
            <span
              className={`font-semibold ${
                game.difficulty === "easy"
                  ? "text-arena-400"
                  : game.difficulty === "medium"
                    ? "text-git-400"
                    : "text-battle-400"
              }`}
            >
              {game.difficulty.toUpperCase()}
            </span>
          </span>
          <span>
            Conflicts: <span className="font-semibold text-slate-300">{game.totalConflicts}</span>
          </span>
        </div>
      </div>
    </div>
  );
}
