"use client";

import { useAuth } from "@/lib/auth-context";
import Link from "next/link";
import { useEffect, useState } from "react";

interface LeaderboardEntry {
  rank: number;
  id: string;
  username: string;
  avatarUrl: string | null;
  elo: number;
  wins: number;
  losses: number;
  winRate: number;
  winStreak: number;
  level: number;
}

export default function HomePage() {
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loadingLb, setLoadingLb] = useState(true);

  useEffect(() => {
    fetch("/api/leaderboard")
      .then((r) => r.json())
      .then((d) => setLeaderboard(d.leaderboard?.slice(0, 5) || []))
      .catch(() => {})
      .finally(() => setLoadingLb(false));
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      {/* Nav */}
      <nav className="border-b border-slate-800/50 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl">⚔️</span>
            <span className="text-lg font-bold text-white">
              Merge<span className="text-arena-400">Conflict</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            {user ? (
              <>
                <Link
                  href="/lobby"
                  className="rounded-lg bg-arena-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-arena-500"
                >
                  Play Now
                </Link>
                <Link
                  href="/lobby"
                  className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:border-slate-600"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-arena-800 text-xs font-bold text-arena-300">
                    {user.username[0].toUpperCase()}
                  </span>
                  {user.username}
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className="text-sm text-slate-400 transition hover:text-white"
                >
                  Login
                </Link>
                <Link
                  href="/auth/register"
                  className="rounded-lg bg-arena-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-arena-500"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden px-6 py-20 text-center">
        {/* Background glow */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.15)_0%,_transparent_60%)]" />

        <div className="relative mx-auto max-w-4xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-arena-800/50 bg-arena-900/30 px-4 py-1.5 text-sm text-arena-300">
            🎮 Now in Beta — First 100 players get legendary status
          </div>

          <h1 className="text-5xl font-extrabold leading-tight tracking-tight md:text-7xl">
            <span className="text-white">Two Devs Enter.</span>
            <br />
            <span className="text-glow text-arena-400">One File Leaves.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-400">
            Real-time coding battles where{" "}
            <span className="text-battle-400 font-semibold">merge conflicts</span> are your
            weapons. Race against an opponent to resolve conflicts and ship clean
            code. Power-ups. Chaos. Glory.
          </p>

          <div className="mt-10 flex items-center justify-center gap-4">
            {user ? (
              <Link
                href="/lobby"
                className="rounded-xl bg-arena-600 px-8 py-4 text-lg font-bold text-white shadow-lg shadow-arena-600/30 transition hover:bg-arena-500 hover:shadow-arena-500/40"
              >
                🎮 Enter the Arena
              </Link>
            ) : (
              <>
                <Link
                  href="/auth/register"
                  className="rounded-xl bg-arena-600 px-8 py-4 text-lg font-bold text-white shadow-lg shadow-arena-600/30 transition hover:bg-arena-500 hover:shadow-arena-500/40"
                >
                  Play Free Now
                </Link>
                <Link
                  href="/auth/login"
                  className="rounded-xl border border-slate-700 px-8 py-4 text-lg font-semibold text-slate-300 transition hover:border-slate-600 hover:text-white"
                >
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 backdrop-blur-sm">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-arena-900/50 text-2xl">
              ⚔️
            </div>
            <h3 className="mb-2 text-lg font-bold text-white">1v1 Code Battles</h3>
            <p className="text-sm leading-relaxed text-slate-400">
              Real-time head-to-head coding. Both players edit the same file.
              First to resolve all merge conflicts and submit wins.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 backdrop-blur-sm">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-git-900/50 text-2xl">
              ⚡
            </div>
            <h3 className="mb-2 text-lg font-bold text-white">Power-Ups</h3>
            <p className="text-sm leading-relaxed text-slate-400">
              Auto-Resolve, Blame Teammate, Nuke Their Changes, and more. Use
              them wisely to tip the scales in your favor.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 backdrop-blur-sm">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-purple-900/50 text-2xl">
              📺
            </div>
            <h3 className="mb-2 text-lg font-bold text-white">Twitch Ready</h3>
            <p className="text-sm leading-relaxed text-slate-400">
              Streamer mode with chat-powered power-ups. Viewers vote to help
              or sabotage. Built for epic streams.
            </p>
          </div>
        </div>
      </section>

      {/* Leaderboard Preview */}
      <section className="mx-auto max-w-3xl px-6 pb-20">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 backdrop-blur-sm">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">🏆 Leaderboard</h2>
            <Link
              href="/leaderboard"
              className="text-sm text-arena-400 transition hover:text-arena-300"
            >
              View all →
            </Link>
          </div>

          {loadingLb ? (
            <div className="flex justify-center py-8">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-arena-500 border-t-transparent" />
            </div>
          ) : leaderboard.length === 0 ? (
            <div className="py-8 text-center text-slate-500">
              No players yet. Be the first!
            </div>
          ) : (
            <div className="space-y-3">
              {leaderboard.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/50 px-5 py-3 transition hover:border-slate-700"
                >
                  <div className="flex items-center gap-4">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
                        entry.rank === 1
                          ? "bg-yellow-500/20 text-yellow-400"
                          : entry.rank === 2
                            ? "bg-slate-300/20 text-slate-300"
                            : entry.rank === 3
                              ? "bg-amber-700/20 text-amber-500"
                              : "bg-slate-800 text-slate-500"
                      }`}
                    >
                      {entry.rank}
                    </span>
                    <div>
                      <Link
                        href={`/player/${entry.username}`}
                        className="font-semibold text-white transition hover:text-arena-400"
                      >
                        {entry.username}
                      </Link>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span>Lvl {entry.level}</span>
                        <span>•</span>
                        <span>{entry.elo} ELO</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-white">
                      {entry.wins}W / {entry.losses}L
                    </div>
                    <div className="text-xs text-arena-400">
                      {entry.winRate}% win rate
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800 px-6 py-8 text-center text-sm text-slate-600">
        <p>MergeConflict: The Game — Built with ☕ and chaos</p>
      </footer>
    </div>
  );
}
