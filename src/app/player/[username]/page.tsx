"use client";

import { AuthGuard } from "@/lib/auth-guard";
import { useAuth } from "@/lib/auth-context";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

interface MatchHistoryEntry {
  id: string;
  opponentUsername: string;
  opponentElo: number;
  snippetTitle: string;
  difficulty: string;
  won: boolean;
  draw: boolean;
  duration: number;
  finishedAt: string | null;
}

interface PlayerData {
  user: {
    id: string;
    username: string;
    avatarUrl: string | null;
    elo: number;
    level: number;
    xp: number;
    wins: number;
    losses: number;
    winStreak: number;
    isOnline: boolean;
    createdAt: string;
  };
  matchHistory: MatchHistoryEntry[];
  stats: {
    totalGames: number;
    winRate: number;
    avgGameDuration: number;
  };
}

export default function PlayerPage() {
  return (
    <AuthGuard>
      <PlayerContent />
    </AuthGuard>
  );
}

function PlayerContent() {
  const params = useParams();
  const { user } = useAuth();
  const [data, setData] = useState<PlayerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isFriend, setIsFriend] = useState(false);

  const username = params.username as string;

  useEffect(() => {
    if (!username) return;
    fetch(`/api/player?username=${username}&type=profile`)
      .then((r) => {
        if (!r.ok) throw new Error("Not found");
        return r.json();
      })
      .then((d) => setData(d))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [username]);

  // Check friendship
  useEffect(() => {
    if (!user || !data?.user) return;
    if (user.id === data.user.id) return;
    
    fetch(`/api/friends/list?userId=${user.id}`)
      .then((r) => r.json())
      .then((d) => {
        const friendIds = (d.friends || []).map((f: any) => f.id);
        setIsFriend(friendIds.includes(data.user.id));
      })
      .catch(() => {});
  }, [user, data?.user]);

  const isMe = data?.user.id === user?.id;

  const handleAddFriend = async () => {
    if (!user || !data?.user) return;
    try {
      await fetch("/api/friends/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          targetUserId: data.user.id,
        }),
      });
      alert("✅ Friend request sent!");
    } catch {
      alert("❌ Failed to send request");
    }
  };

  const handleChallenge = async () => {
    if (!user || !data?.user) return;
    try {
      const res = await fetch("/api/challenges/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromUserId: user.id,
          toUserId: data.user.id,
          difficulty: "medium",
        }),
      });
      const r = await res.json();
      if (r.success) {
        alert(`⚔️ Challenge sent to ${data.user.username}!`);
      } else {
        alert(`Error: ${r.error}`);
      }
    } catch {
      alert("❌ Failed to send challenge");
    }
  };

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
          <div className="flex gap-3">
            <Link
              href="/leaderboard"
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:border-slate-600"
            >
              🏆 Leaderboard
            </Link>
            <Link
              href="/lobby"
              className="rounded-lg bg-arena-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-arena-500"
            >
              Play
            </Link>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-4xl px-6 py-12">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-arena-500 border-t-transparent" />
          </div>
        ) : notFound || !data ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-12 text-center">
            <p className="text-4xl">👻</p>
            <p className="mt-4 text-lg text-slate-400">
              Player &quot;{username}&quot; not found
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Profile Card */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 backdrop-blur-sm">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-6">
                  <div
                    className={`flex h-24 w-24 items-center justify-center rounded-full text-4xl font-bold ${
                      isMe
                        ? "bg-arena-700 text-arena-200 ring-2 ring-arena-500/50"
                        : "bg-slate-700 text-slate-300"
                    }`}
                  >
                    {data.user.username[0].toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-3">
                      <h1 className="text-3xl font-bold text-white">
                        {data.user.username}
                      </h1>
                      {isMe && (
                        <span className="rounded-full bg-arena-800/50 px-3 py-0.5 text-xs text-arena-400">
                          YOU
                        </span>
                      )}
                      {data.user.isOnline && (
                        <span className="flex items-center gap-1 text-xs text-arena-400">
                          <span className="h-2 w-2 animate-pulse rounded-full bg-arena-500" />
                          Online
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-slate-400">
                      Level {data.user.level} • {data.user.xp} XP
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Joined{" "}
                      {new Date(data.user.createdAt).toLocaleDateString("en-US", {
                        month: "long",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </div>

                {!isMe && (
                  <div className="flex gap-2">
                    {!isFriend && (
                      <button
                        onClick={handleAddFriend}
                        className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:border-slate-600"
                      >
                        + Add Friend
                      </button>
                    )}
                    <button
                      onClick={handleChallenge}
                      className="rounded-lg bg-battle-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-battle-500"
                    >
                      ⚔️ Challenge
                    </button>
                  </div>
                )}
              </div>

              {/* Stats Grid */}
              <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-5">
                <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-center">
                  <div className="font-mono text-2xl font-bold text-arena-400">
                    {data.user.elo}
                  </div>
                  <div className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">
                    ELO
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-center">
                  <div className="font-mono text-2xl font-bold text-white">
                    {data.user.wins}
                  </div>
                  <div className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">
                    Wins
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-center">
                  <div className="font-mono text-2xl font-bold text-battle-400">
                    {data.user.losses}
                  </div>
                  <div className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">
                    Losses
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-center">
                  <div className="font-mono text-2xl font-bold text-git-400">
                    {data.stats.winRate}%
                  </div>
                  <div className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">
                    Win Rate
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-center">
                  <div className="font-mono text-2xl font-bold text-orange-400">
                    {data.user.winStreak > 0 ? `🔥 ${data.user.winStreak}` : "—"}
                  </div>
                  <div className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">
                    Streak
                  </div>
                </div>
              </div>
            </div>

            {/* Match History */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 backdrop-blur-sm">
              <h2 className="mb-4 text-lg font-bold text-white">
                📜 Recent Matches ({data.matchHistory.length})
              </h2>
              {data.matchHistory.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-8 text-center">
                  <p className="text-3xl">🎮</p>
                  <p className="mt-2 text-sm text-slate-500">
                    No matches yet. Time to enter the arena!
                  </p>
                  {isMe && (
                    <Link
                      href="/lobby"
                      className="mt-4 inline-block rounded-lg bg-arena-600 px-6 py-2 text-sm font-semibold text-white hover:bg-arena-500"
                    >
                      Play Now
                    </Link>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  {data.matchHistory.map((match) => (
                    <div
                      key={match.id}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3 transition ${
                        match.won
                          ? "border-arena-800/50 bg-arena-900/20"
                          : match.draw
                            ? "border-slate-800 bg-slate-900/50"
                            : "border-battle-800/30 bg-battle-900/10"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-full text-lg font-bold ${
                            match.won
                              ? "bg-arena-700/50 text-arena-300"
                              : match.draw
                                ? "bg-slate-700/50 text-slate-400"
                                : "bg-battle-700/50 text-battle-300"
                          }`}
                        >
                          {match.won ? "W" : match.draw ? "=" : "L"}
                        </span>
                        <div>
                          <div className="flex items-center gap-2 text-sm">
                            <span className="text-slate-400">vs</span>
                            <Link
                              href={`/player/${match.opponentUsername}`}
                              className="font-semibold text-white hover:text-arena-400"
                            >
                              {match.opponentUsername}
                            </Link>
                            <span className="text-xs text-slate-600">
                              ({match.opponentElo} ELO)
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                            <span>📝 {match.snippetTitle}</span>
                            <span>•</span>
                            <span
                              className={`capitalize ${
                                match.difficulty === "easy"
                                  ? "text-arena-400"
                                  : match.difficulty === "medium"
                                    ? "text-git-400"
                                    : "text-battle-400"
                              }`}
                            >
                              {match.difficulty}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        {match.duration > 0 && (
                          <p className="font-mono text-sm text-slate-400">
                            {Math.floor(match.duration / 60)}:
                            {(match.duration % 60).toString().padStart(2, "0")}
                          </p>
                        )}
                        {match.finishedAt && (
                          <p className="mt-0.5 text-[10px] text-slate-600">
                            {new Date(match.finishedAt).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
