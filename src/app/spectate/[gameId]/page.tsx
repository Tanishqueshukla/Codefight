"use client";

import { use, useEffect, useState } from "react";
import { useSpectate } from "@/hooks/use-spectate";
import StreamOverlay from "@/components/StreamOverlay";
import TwitchChat from "@/components/TwitchChat";
import Link from "next/link";

export default function SpectatePage(props: { params: Promise<{ gameId: string }> }) {
  const params = use(props.params);
  const { data, loading, error } = useSpectate(params.gameId);
  const [showChat, setShowChat] = useState(true);
  const [overlayOnly] = useState(() =>
    typeof window !== "undefined" && window.localStorage.getItem("spectateOverlayOnly") === "true"
  );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-purple-500 border-t-transparent" />
          <p className="text-slate-400">Connecting to match...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950">
        <div className="text-center">
          <p className="mb-4 text-6xl">📺</p>
          <h1 className="text-2xl font-bold text-white">Match Not Found</h1>
          <p className="mt-2 text-slate-400">
            This match may have ended or the ID is invalid
          </p>
          <Link
            href="/lobby"
            className="mt-6 inline-block rounded-lg bg-arena-600 px-6 py-3 text-sm font-semibold text-white hover:bg-arena-500"
          >
            Back to Lobby
          </Link>
        </div>
      </div>
    );
  }

  // Overlay-only mode (for OBS browser source)
  if (overlayOnly) {
    return (
      <div className="h-screen w-screen">
        <StreamOverlay data={data} transparent />
      </div>
    );
  }

  const finished = data.state === "finished" || data.state === "timeout";

  return (
    <div className="flex h-screen flex-col bg-slate-950">
      {/* Top bar */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/50 px-4 py-2">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-xl">⚔️</span>
            <span className="text-sm font-bold text-white">
              Merge<span className="text-arena-400">Conflict</span>
            </span>
          </Link>
          <span className="rounded-full border border-purple-500/50 bg-purple-900/30 px-3 py-0.5 text-xs font-semibold text-purple-300">
            📺 SPECTATING
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/overlay/${params.gameId}`}
            target="_blank"
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:border-slate-600"
          >
            🎬 OBS Overlay
          </Link>
          {finished && (
            <Link
              href={`/replay/${params.gameId}`}
              className="rounded-lg bg-git-500 px-3 py-1.5 text-xs font-bold text-slate-900 hover:bg-git-400"
            >
              📸 Share Clip
            </Link>
          )}
          <button
            onClick={() => setShowChat(!showChat)}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:border-slate-600"
          >
            {showChat ? "Hide" : "Show"} Chat
          </button>
        </div>
      </div>

      {/* Main area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Game view */}
        <div className={`flex-1 overflow-auto ${showChat ? "" : ""}`}>
          <StreamOverlay data={data} transparent={false} />
        </div>

        {/* Chat sidebar */}
        {showChat && (
          <div className="w-80 border-l border-slate-800">
            <TwitchChat
              gameId={params.gameId}
              player1Id={data.player1.id}
              player2Id={data.player2.id}
              player1Name={data.player1.username}
              player2Name={data.player2.username}
              disabled={finished}
            />
          </div>
        )}
      </div>

      {/* Victory banner */}
      {finished && data.winnerId && (
        <div className="border-t-2 border-arena-500 bg-gradient-to-r from-arena-900/50 via-slate-900 to-arena-900/50 p-4 text-center">
          <p className="text-glow text-2xl font-black text-arena-400">
            🏆{" "}
            {data.winnerId === data.player1.id
              ? data.player1.username
              : data.player2.username}{" "}
            WINS!
          </p>
          <p className="mt-1 text-sm text-slate-400">
            GG! Thanks for watching.{" "}
            <Link href="/lobby" className="text-arena-400 hover:underline">
              Join the next match
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
