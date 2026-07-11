"use client";

import { use } from "react";
import { useSpectate } from "@/hooks/use-spectate";
import StreamOverlay from "@/components/StreamOverlay";

export default function OverlayPage(props: { params: Promise<{ gameId: string }> }) {
  const params = use(props.params);
  const { data, loading, error } = useSpectate(params.gameId, 300);

  if (loading || !data) {
    return <div className="h-screen w-screen bg-transparent" />;
  }

  if (error) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-transparent">
        <div className="rounded-2xl border border-red-500/50 bg-red-900/20 px-8 py-4 backdrop-blur-md">
          <p className="text-sm font-semibold text-red-400">
            ⚠️ Match not found
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-transparent p-4">
      <StreamOverlay data={data} transparent />
    </div>
  );
}
