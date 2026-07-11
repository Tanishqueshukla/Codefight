"use client";

import { AuthGuard } from "@/lib/auth-guard";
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
  xp: number;
}

export default function LeaderboardPage() {
  return (
    <AuthGuard>
      <LeaderboardContent />
    </AuthGuard>
  );
}

function LeaderboardContent() {
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/leaderboard")
      .then((r) => r.json())
      .then((d) => setLeaderboard(d.leaderboard || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <nav className="border-b border-slate-800/50 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-3">
            <span className="text-2xl">⚔️</span>
            <span className="text-lg font-bold text-white">
              Merge<span className="text-arena-400">Conflict</span>
            </span>
          </Link>
          <Link
            href="/lobby"
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:border-slate-600"
          >
            ← Back to Arena
          </Link>
        </div>
      </nav>

      <main className="mx-auto max-w-4xl px-6 py-12">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold text-white">🏆 Leaderboard</h1>
          <p className="mt-2 text-slate-400">
            The most feared merge conflict warriors
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-arena-500 border-t-transparent" />
          </div>
        ) : leaderboard.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-12 text-center">
            <p className="text-4xl">🏜️</p>
            <p className="mt-4 text-lg text-slate-400">
              No warriors yet. Be the first to enter the arena!
            </p>
            <Link
              href="/lobby"
              className="mt-6 inline-block rounded-lg bg-arena-600 px-6 py-3 font-semibold text-white transition hover:bg-arena-500"
            >
              Play Now
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {leaderboard.map((entry) => {
              const isMe = entry.id === user?.id;
              return (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between rounded-xl border px-5 py-4 transition ${
                    isMe
                      ? "border-arena-700/50 bg-arena-900/20"
                      : "border-slate-800 bg-slate-900/40 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    {/* Rank */}
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg font-bold ${
                        entry.rank === 1
                          ? "bg-yellow-500/20 text-yellow-400 ring-1 ring-yellow-500/30"
                          : entry.rank === 2
                            ? "bg-slate-300/20 text-slate-300 ring-1 ring-slate-300/30"
                            : entry.rank === 3
                              ? "bg-amber-700/20 text-amber-500 ring-1 ring-amber-700/30"
                              : "bg-slate-800 text-slate-500"
                      }`}
                    >
                      {entry.rank}
                    </span>

                    {/* Avatar + Name */}
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold ${
                          isMe
                            ? "bg-arena-700 text-arena-200"
                            : "bg-slate-700 text-slate-300"
                        }`}
                      >
                        {entry.username[0].toUpperCase()}
                      </div>
                      <div>
                        <Link
                          href={`/player/${entry.username}`}
                          className={`font-semibold transition hover:text-arena-400 ${
                            isMe ? "text-arena-300" : "text-white"
                          }`}
                        >
                          {entry.username}
                          {isMe && (
                            <span className="ml-2 text-xs text-arena-500">(you)</span>
                          )}
                        </Link>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span>Lvl {entry.level}</span>
                          <span>•</span>
                          <span>{entry.xp} XP</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <div className="font-mono text-lg font-bold text-white">
                        {entry.elo}
                      </div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-600">
                        ELO
                      </div>
                    </div>
                    <div className="hidden text-right sm:block">
                      <div className="text-sm font-semibold text-white">
                        {entry.wins}W / {entry.losses}L
                      </div>
                      <div className="text-xs text-slate-500">{entry.winRate}%</div>
                    </div>
                    <div className="hidden text-right md:block">
                      <div
                        className={`text-sm font-semibold ${
                          entry.winStreak >= 3
                            ? "text-git-400"
                            : "text-slate-300"
                        }`}
                      >
                        {entry.winStreak > 0 ? `🔥 ${entry.winStreak}` : "—"}
                      </div>
                      <div className="text-xs text-slate-500">Streak</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
