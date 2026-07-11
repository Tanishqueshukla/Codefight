"use client";

import { AuthGuard } from "@/lib/auth-guard";
import { useAuth } from "@/lib/auth-context";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function StreamerPage() {
  return (
    <AuthGuard>
      <StreamerContent />
    </AuthGuard>
  );
}

function StreamerContent() {
  const { user, refreshUser } = useAuth();
  const [linking, setLinking] = useState(false);
  const [customUsername, setCustomUsername] = useState("");
  const [activeGameId, setActiveGameId] = useState<string | null>(null);

  const isStreamer = user?.twitchId;

  const handleLinkTwitch = async () => {
    if (!user) return;
    setLinking(true);
    try {
      const res = await fetch("/api/twitch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          twitchUsername: customUsername || undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        await refreshUser();
      }
    } catch {} finally {
      setLinking(false);
    }
  };

  const handleUnlink = async () => {
    if (!user || !confirm("Unlink your Twitch account?")) return;
    try {
      await fetch("/api/twitch", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id }),
      });
      await refreshUser();
    } catch {}
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-purple-950/20 to-slate-950">
      <nav className="border-b border-slate-800 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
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
            Play
          </Link>
        </div>
      </nav>

      <main className="mx-auto max-w-4xl px-6 py-12">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-black text-white">📺 Streamer Dashboard</h1>
          <p className="mt-2 text-slate-400">
            Connect your Twitch and let viewers control the game
          </p>
        </div>

        {/* Twitch Link */}
        <div className="rounded-3xl border border-purple-500/30 bg-gradient-to-br from-purple-900/20 to-slate-900 p-8">
          {isStreamer ? (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-purple-600 ring-4 ring-purple-400/50">
                <span className="text-4xl">🎬</span>
              </div>
              <p className="text-sm text-slate-400">Twitch Linked</p>
              <p className="text-2xl font-bold text-white">
                @{user?.twitchUsername}
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <a
                  href={`https://twitch.tv/${user?.twitchUsername}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-purple-600 px-6 py-2 text-sm font-bold text-white hover:bg-purple-500"
                >
                  Visit Channel
                </a>
                <button
                  onClick={handleUnlink}
                  className="rounded-lg border border-slate-700 px-6 py-2 text-sm text-slate-400 hover:border-slate-600"
                >
                  Unlink
                </button>
              </div>
            </div>
          ) : (
            <div>
              <h2 className="mb-2 text-xl font-bold text-white">
                Connect Twitch Account
              </h2>
              <p className="mb-4 text-sm text-slate-400">
                Link your Twitch account to enable viewer-powered chaos:
              </p>
              <ul className="mb-6 space-y-2 text-sm text-slate-300">
                <li className="flex items-center gap-2">
                  <span className="text-purple-400">✓</span> Viewers vote on power-ups via chat
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-purple-400">✓</span> Auto-generated OBS overlay URL
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-purple-400">✓</span> Streamer badge on your profile
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-purple-400">✓</span> Priority in matchmaking queue
                </li>
              </ul>

              <div className="mb-4">
                <label className="mb-2 block text-sm text-slate-400">
                  Twitch Username (optional, auto-generated if blank)
                </label>
                <input
                  type="text"
                  value={customUsername}
                  onChange={(e) => setCustomUsername(e.target.value)}
                  placeholder="your_twitch_username"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white outline-none focus:border-purple-500"
                />
              </div>

              <button
                onClick={handleLinkTwitch}
                disabled={linking}
                className="w-full rounded-xl bg-purple-600 px-6 py-3 font-bold text-white shadow-lg shadow-purple-600/30 transition hover:bg-purple-500 disabled:opacity-50"
              >
                {linking ? "Linking..." : "🔗 Connect with Twitch"}
              </button>
              <p className="mt-3 text-center text-xs text-slate-600">
                * In production, this would use real Twitch OAuth
              </p>
            </div>
          )}
        </div>

        {/* Stream Tools */}
        {isStreamer && (
          <div className="mt-6 space-y-6">
            <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-8">
              <h2 className="mb-4 text-xl font-bold text-white">
                🎬 Stream Setup
              </h2>
              
              <div className="space-y-4">
                <div>
                  <p className="mb-2 text-sm font-semibold text-slate-300">
                    1. Start a match
                  </p>
                  <Link
                    href="/lobby"
                    className="inline-block rounded-lg bg-arena-600 px-4 py-2 text-sm font-semibold text-white hover:bg-arena-500"
                  >
                    Go to Lobby
                  </Link>
                </div>

                <div>
                  <p className="mb-2 text-sm font-semibold text-slate-300">
                    2. Get your overlay URL (add as Browser Source in OBS)
                  </p>
                  <p className="text-xs text-slate-500">
                    Format: <code className="text-purple-400">yourdomain.com/overlay/[gameId]</code>
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Get the gameId from your match URL when you start playing.
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-sm font-semibold text-slate-300">
                    3. Share the spectate link with viewers
                  </p>
                  <p className="text-xs text-slate-500">
                    Format: <code className="text-purple-400">yourdomain.com/spectate/[gameId]</code>
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-sm font-semibold text-slate-300">
                    4. Viewers type commands in chat:
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <code className="rounded bg-slate-900 p-2 text-git-400">
                      !nuke @opponent
                    </code>
                    <code className="rounded bg-slate-900 p-2 text-git-400">
                      !blame @opponent
                    </code>
                    <code className="rounded bg-slate-900 p-2 text-git-400">
                      !auto-resolve @you
                    </code>
                    <code className="rounded bg-slate-900 p-2 text-git-400">
                      !force-push @opponent
                    </code>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    5 votes on the same command triggers the power-up automatically.
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Links */}
            <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-8">
              <h2 className="mb-4 text-xl font-bold text-white">
                🚀 Quick Links
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <Link
                  href="/lobby"
                  className="rounded-xl border border-slate-700 bg-slate-950/50 p-4 transition hover:border-arena-600"
                >
                  <p className="text-lg">🎮</p>
                  <p className="mt-1 font-semibold text-white">Play a Match</p>
                  <p className="text-xs text-slate-500">Start a new game</p>
                </Link>
                <Link
                  href="/leaderboard"
                  className="rounded-xl border border-slate-700 bg-slate-950/50 p-4 transition hover:border-arena-600"
                >
                  <p className="text-lg">🏆</p>
                  <p className="mt-1 font-semibold text-white">Leaderboard</p>
                  <p className="text-xs text-slate-500">See top players</p>
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
