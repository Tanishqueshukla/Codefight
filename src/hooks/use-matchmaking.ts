"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";

export function useMatchmaking(userId: string | undefined) {
  const [queued, setQueued] = useState(false);
  const [waitTime, setWaitTime] = useState(0);
  const [position, setPosition] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const router = useRouter();

  const joinQueue = useCallback(async () => {
    if (!userId) return;
    setError(null);
    try {
      const res = await fetch("/api/matchmaking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action: "join" }),
      });
      if (!res.ok) throw new Error("Failed to join queue");
      setQueued(true);
    } catch (err) {
      setError("Failed to join queue");
    }
  }, [userId]);

  const leaveQueue = useCallback(async () => {
    if (!userId) return;
    try {
      await fetch("/api/matchmaking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action: "leave" }),
      });
      setQueued(false);
    } catch {
      // ignore
    }
  }, [userId]);

  useEffect(() => {
    if (!queued || !userId) return;

    const checkStatus = async () => {
      try {
        const res = await fetch(`/api/matchmaking?userId=${userId}`);
        const data = await res.json();

        if (data.matched && data.gameId) {
          setQueued(false);
          router.push(`/game?gameId=${data.gameId}`);
          return;
        }

        setWaitTime(data.waitTime || 0);
        setPosition(data.position || 0);
        
        if (!data.queued) {
          setQueued(false);
        }
      } catch {
        // ignore
      }
    };

    checkStatus();
    intervalRef.current = setInterval(checkStatus, 1500);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [queued, userId, router]);

  return { queued, waitTime, position, error, joinQueue, leaveQueue };
}
