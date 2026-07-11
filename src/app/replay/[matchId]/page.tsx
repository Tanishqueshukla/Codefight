"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface MatchData {
  id: string;
  state: string;
  difficulty: string;
  snippetTitle: string;
  duration: number;
  startedAt: string | null;
  finishedAt: string | null;
  player1: {
    id: string;
    username: string;
    elo: number;
  };
  player2: {
    id: string;
    username: string;
    elo: number;
  };
  winner: { id: string; username: string } | null;
}

export default function ReplayPage(props: { params: Promise<{ matchId: string }> }) {
  const params = use(props.params);
  const router = useRouter();
  const [data, setData] = useState<MatchData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch(`/api/matches?matchId=${params.matchId}`)
      .then((r) => r.json())
      .then((d) => setData(d))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [params.matchId]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-purple-500 border-t-transparent" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950">
        <div className="text-center">
          <p className="mb-4 text-6xl">🎬</p>
          <h1 className="text-2xl font-bold text-white">Match not found</h1>
          <Link href="/lobby" className="mt-6 inline-block text-arena-400 hover:underline">
            Go to lobby
          </Link>
        </div>
      </div>
    );
  }

  const winnerName = data.winner?.username || "Draw";
  const loserName =
    data.winner?.id === data.player1.id
      ? data.player2.username
      : data.player1.username;

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/replay/${params.matchId}`
      : "";

  const shareText = `🏆 ${winnerName} just crushed ${loserName} in MergeConflict! ${data.difficulty} mode • ${Math.floor(data.duration / 60)}m${data.duration % 60}s • Can you beat this?`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText}\n\n${shareUrl}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleShareTwitter = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
    window.open(url, "_blank");
  };

  const handleShareDiscord = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      alert("✅ Copied! Paste into Discord.");
    } catch {}
  };

  const mins = Math.floor(data.duration / 60);
  const secs = data.duration % 60;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-purple-950/20 to-slate-950">
      <nav className="border-b border-slate-800 bg-slate-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-xl">⚔️</span>
            <span className="text-sm font-bold text-white">
              Merge<span className="text-arena-400">Conflict</span>
            </span>
          </Link>
          <Link
            href="/lobby"
            className="rounded-lg bg-arena-600 px-4 py-2 text-sm font-semibold text-white hover:bg-arena-500"
          >
            Play Again
          </Link>
        </div>
      </nav>

      <main className="mx-auto max-w-3xl px-6 py-12">
        {/* Clip card */}
        <div className="overflow-hidden rounded-3xl border border-purple-500/30 bg-gradient-to-br from-slate-900 via-slate-950 to-purple-950/30 shadow-2xl">
          {/* Header */}
          <div className="bg-gradient-to-r from-arena-600/20 via-purple-600/20 to-battle-600/20 p-8 text-center">
            <p className="mb-2 text-sm font-bold uppercase tracking-widest text-purple-300">
              🎬 Match Highlight
            </p>
            <h1 className="text-glow text-4xl font-black text-white">
              {data.winner ? "VICTORY!" : "DRAW!"}
            </h1>
            <p className="mt-3 text-slate-300">
              {data.winner ? (
                <>
                  <span className="font-bold text-arena-400">{winnerName}</span>
                  {" "}defeated{" "}
                  <span className="font-bold text-battle-400">{loserName}</span>
                </>
              ) : (
                <span className="text-slate-400">
                  {data.player1.username} vs {data.player2.username} ended in a draw
                </span>
              )}
            </p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 border-t border-b border-slate-800 bg-slate-950/50">
            <div className="border-r border-slate-800 p-6 text-center">
              <p className="text-3xl font-black text-arena-400">
                {mins}:{secs.toString().padStart(2, "0")}
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">
                Duration
              </p>
            </div>
            <div className="border-r border-slate-800 p-6 text-center">
              <p
                className={`text-3xl font-black capitalize ${
                  data.difficulty === "easy"
                    ? "text-arena-400"
                    : data.difficulty === "medium"
                      ? "text-git-400"
                      : "text-battle-400"
                }`}
              >
                {data.difficulty}
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">
                Difficulty
              </p>
            </div>
            <div className="p-6 text-center">
              <p className="text-3xl font-black text-white">
                {data.snippetTitle.split(" ")[0]}
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">
                Challenge
              </p>
            </div>
          </div>

          {/* Player vs Player */}
          <div className="flex items-center justify-around p-8">
            <div className="text-center">
              <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-arena-700 text-3xl font-black text-white ring-4 ring-arena-500/50">
                {data.player1.username[0].toUpperCase()}
              </div>
              <p className="font-bold text-white">{data.player1.username}</p>
              <p className="text-xs text-slate-500">{data.player1.elo} ELO</p>
              {data.winner?.id === data.player1.id && (
                <p className="mt-1 text-xs font-bold text-arena-400">🏆 WINNER</p>
              )}
            </div>

            <div className="text-5xl font-black text-slate-600">VS</div>

            <div className="text-center">
              <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-battle-700 text-3xl font-black text-white ring-4 ring-battle-500/50">
                {data.player2.username[0].toUpperCase()}
              </div>
              <p className="font-bold text-white">{data.player2.username}</p>
              <p className="text-xs text-slate-500">{data.player2.elo} ELO</p>
              {data.winner?.id === data.player2.id && (
                <p className="mt-1 text-xs font-bold text-battle-400">🏆 WINNER</p>
              )}
            </div>
          </div>

          {/* Share buttons */}
          <div className="border-t border-slate-800 bg-slate-950/50 p-6">
            <p className="mb-4 text-center text-sm font-bold text-slate-300">
              Share this epic battle
            </p>
            <div className="grid grid-cols-3 gap-3">
              <button
                onClick={handleShareTwitter}
                className="rounded-xl bg-sky-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-sky-400"
              >
                🐦 Twitter
              </button>
              <button
                onClick={handleShareDiscord}
                className="rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-indigo-500"
              >
                💬 Discord
              </button>
              <button
                onClick={handleCopy}
                className="rounded-xl bg-slate-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-600"
              >
                {copied ? "✓ Copied!" : "📋 Copy Link"}
              </button>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-8 flex justify-center gap-3">
          <Link
            href="/lobby"
            className="rounded-xl bg-arena-600 px-8 py-3 font-bold text-white shadow-lg shadow-arena-600/30 hover:bg-arena-500"
          >
            🎮 Play Again
          </Link>
          <Link
            href="/leaderboard"
            className="rounded-xl border border-slate-700 px-8 py-3 font-bold text-white hover:border-slate-600"
          >
            🏆 Leaderboard
          </Link>
        </div>
      </main>
    </div>
  );
}
