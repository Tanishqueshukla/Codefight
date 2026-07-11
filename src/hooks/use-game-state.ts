"use client";

import { useEffect, useState, useRef } from "react";

export interface GameState {
  id: string;
  state: "waiting" | "countdown" | "playing" | "submitted" | "judging" | "finished" | "timeout";
  difficulty: "easy" | "medium" | "hard";
  snippetTitle: string;
  timerDuration: number;
  startedAt?: number;
  finishedAt?: number;
  winnerId?: string;
  totalConflicts: number;
  botMode: boolean;
  player1: {
    id: string;
    username: string;
    elo: number;
    resolvedConflicts: number;
    submitted: boolean;
    powerUpsUsed: string[];
    cursorPosition: { lineNumber: number; column: number };
  };
  player2: {
    id: string;
    username: string;
    elo: number;
    resolvedConflicts: number;
    submitted: boolean;
    powerUpsUsed: string[];
    cursorPosition: { lineNumber: number; column: number };
  };
  powerUpEffects: Array<{
    type: string;
    playerId: string;
    targetId: string;
    activatedAt: number;
    expiresAt: number;
  }>;
}

export function useGameState(gameId: string | null, pollInterval = 300) {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!gameId) return;

    const fetchState = async () => {
      try {
        const res = await fetch(`/api/game/state?gameId=${gameId}`);
        if (!res.ok) {
          throw new Error("Failed to fetch game state");
        }
        const data = await res.json();
        setGameState(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    };

    fetchState();
    intervalRef.current = setInterval(fetchState, pollInterval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [gameId, pollInterval]);

  return { gameState, loading, error };
}
