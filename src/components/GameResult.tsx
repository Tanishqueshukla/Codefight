"use client";

import { GameState } from "@/hooks/use-game-state";
import { useRouter } from "next/navigation";

interface GameResultProps {
  game: GameState;
  currentUserId: string;
}

export default function GameResult({ game, currentUserId }: GameResultProps) {
  const router = useRouter();

  const isPlayer1Me = game.player1.id === currentUserId;
  const me = isPlayer1Me ? game.player1 : game.player2;
  const opponent = isPlayer1Me ? game.player2 : game.player1;

  const iWon = game.winnerId === currentUserId;
  const isDraw = !game.winnerId;
  const isTimeout = game.state === "timeout";

  // Calculate stats
  const duration = game.finishedAt && game.startedAt 
    ? Math.floor((game.finishedAt - game.startedAt) / 1000)
    : 0;
  const mins = Math.floor(duration / 60);
  const secs = duration % 60;

  // Calculate rewards (approximate - real values come from server)
  const xpGained = iWon ? 50 : 10;
  const eloChange = iWon ? 25 : -15;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md">
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 shadow-2xl">
        {/* Background glow */}
        {iWon && (
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.2)_0%,_transparent_60%)]" />
        )}

        {/* Header */}
        <div className="relative border-b border-slate-800 bg-slate-950/50 px-8 py-6 text-center">
          {iWon ? (
            <>
              <div className="mb-2 text-6xl">🏆</div>
              <h2 className="text-glow text-3xl font-black text-arena-400">
                VICTORY!
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                You resolved all conflicts first!
              </p>
            </>
          ) : isDraw || isTimeout ? (
            <>
              <div className="mb-2 text-6xl">⏱️</div>
              <h2 className="text-3xl font-black text-slate-300">DRAW</h2>
              <p className="mt-2 text-sm text-slate-400">Time ran out</p>
            </>
          ) : (
            <>
              <div className="mb-2 text-6xl">💀</div>
              <h2 className="text-3xl font-black text-battle-400">DEFEAT</h2>
              <p className="mt-2 text-sm text-slate-400">
                {opponent.username} won this round
              </p>
            </>
          )}
        </div>

        {/* Stats */}
        <div className="relative px-8 py-6">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-center">
              <p className="font-mono text-2xl font-bold text-white">
                {mins}:{secs.toString().padStart(2, "0")}
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">
                Duration
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-center">
              <p className="font-mono text-2xl font-bold text-white">
                {me.resolvedConflicts}/{game.totalConflicts}
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">
                Resolved
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-center">
              <p className="font-mono text-2xl font-bold text-white">
                {me.powerUpsUsed.length}
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">
                Power-Ups
              </p>
            </div>
          </div>

          {/* Rewards */}
          {(iWon || !isDraw) && (
            <div className="mt-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
              <p className="mb-3 text-center text-xs font-bold uppercase tracking-wider text-slate-500">
                Rewards
              </p>
              <div className="flex items-center justify-around">
                <div className="text-center">
                  <p
                    className={`font-mono text-xl font-bold ${
                      iWon ? "text-arena-400" : "text-battle-400"
                    }`}
                  >
                    {eloChange > 0 ? "+" : ""}
                    {eloChange}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">
                    ELO
                  </p>
                </div>
                <div className="text-center">
                  <p className="font-mono text-xl font-bold text-git-400">
                    +{xpGained}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">
                    XP
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Match summary */}
          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
                    iWon
                      ? "bg-arena-700 text-arena-200"
                      : "bg-slate-700 text-slate-300"
                  }`}
                >
                  {me.username[0].toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">
                    {me.username}
                  </p>
                  <p className="text-xs text-slate-500">
                    {me.resolvedConflicts} resolved
                  </p>
                </div>
              </div>
              <span className="text-xs text-slate-600">VS</span>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-semibold text-white">
                    {opponent.username}
                  </p>
                  <p className="text-xs text-slate-500">
                    {opponent.resolvedConflicts} resolved
                  </p>
                </div>
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
                    !iWon && !isDraw
                      ? "bg-battle-700 text-battle-200"
                      : "bg-slate-700 text-slate-300"
                  }`}
                >
                  {opponent.username[0].toUpperCase()}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="relative grid grid-cols-3 gap-2 border-t border-slate-800 bg-slate-950/30 p-6">
          <button
            onClick={() => router.push("/lobby")}
            className="rounded-lg border border-slate-700 px-4 py-3 text-sm font-semibold text-slate-300 transition hover:border-slate-600 hover:bg-slate-800/50"
          >
            Lobby
          </button>
          <button
            onClick={() => router.push(`/replay/${game.id}`)}
            className="rounded-lg bg-git-500 px-4 py-3 text-sm font-bold text-slate-900 shadow-lg shadow-git-500/30 transition hover:bg-git-400"
          >
            📸 Share Clip
          </button>
          <button
            onClick={() => router.push("/game?new=1")}
            className="rounded-lg bg-arena-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-arena-600/30 transition hover:bg-arena-500"
          >
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
}
