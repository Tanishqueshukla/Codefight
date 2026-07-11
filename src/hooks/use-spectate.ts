"use client";

import { useEffect, useState } from "react";

export interface SpectateData {
  id: string;
  state: string;
  difficulty: string;
  snippetTitle: string;
  timerDuration: number;
  startedAt?: number;
  finishedAt?: number;
  winnerId?: string;
  totalConflicts: number;
  botMode: boolean;
  conflictedCode: string;
  initialCode: string;
  solutionCode?: string;
  player1: {
    id: string;
    username: string;
    elo: number;
    currentCode: string;
    cursorPosition: { lineNumber: number; column: number };
    resolvedConflicts: number;
    submitted: boolean;
    powerUpsUsed: string[];
  };
  player2: {
    id: string;
    username: string;
    elo: number;
    currentCode: string;
    cursorPosition: { lineNumber: number; column: number };
    resolvedConflicts: number;
    submitted: boolean;
    powerUpsUsed: string[];
  };
  powerUpEffects: Array<{
    type: string;
    playerId: string;
    targetId: string;
    activatedAt: number;
    expiresAt: number;
  }>;
  spectatorCount: number;
}

export function useSpectate(gameId: string | null, pollInterval = 400) {
  const [data, setData] = useState<SpectateData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!gameId) return;

    const fetchSpectate = async () => {
      try {
        const res = await fetch(`/api/spectate?gameId=${gameId}`);
        if (!res.ok) throw new Error("Failed");
        const json = await res.json();
        setData(json);
        setError(null);
      } catch (err) {
        setError("Game not found or expired");
      } finally {
        setLoading(false);
      }
    };

    fetchSpectate();
    const interval = setInterval(fetchSpectate, pollInterval);
    return () => clearInterval(interval);
  }, [gameId, pollInterval]);

  return { data, loading, error };
}
