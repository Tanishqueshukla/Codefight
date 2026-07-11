"use client";

import { AuthGuard } from "@/lib/auth-guard";
import { useAuth } from "@/lib/auth-context";
import { useSearchParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { useGameState } from "@/hooks/use-game-state";
import CodeEditor from "@/components/CodeEditor";
import PowerUpBar from "@/components/PowerUpBar";
import GameHeader from "@/components/GameHeader";
import GameResult from "@/components/GameResult";

export default function GamePage() {
  return (
    <AuthGuard>
      <Suspense fallback={<GameLoading message="Preparing arena..." />}>
        <GameContent />
      </Suspense>
    </AuthGuard>
  );
}

function GameLoading({ message = "Loading..." }: { message?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950">
      <div className="flex flex-col items-center gap-4">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-arena-500 border-t-transparent" />
        <p className="text-slate-400">{message}</p>
      </div>
    </div>
  );
}

function GameContent() {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const difficulty = (searchParams.get("difficulty") || "medium") as
    | "easy"
    | "medium"
    | "hard";
  const botMode = searchParams.get("bot") !== "false";

  const [gameId, setGameId] = useState<string | null>(() => searchParams.get("gameId"));
  const [code, setCode] = useState("");
  const [countdown, setCountdown] = useState<number | null>(null);
  const [creating, setCreating] = useState(() => !searchParams.get("gameId"));
  const [error, setError] = useState<string | null>(null);
  const [isFrozen, setIsFrozen] = useState(false);
  const [isLagging, setIsLagging] = useState(false);
  const [opponentPowerUps, setOpponentPowerUps] = useState<string[]>([]);
  const [showPowerUpNotification, setShowPowerUpNotification] = useState<string | null>(null);

  const cursorRef = useRef<{ lineNumber: number; column: number }>({
    lineNumber: 1,
    column: 1,
  });
  const lastUpdateRef = useRef(0);
  const startTimeRef = useRef(0);

  const activeGameId = gameId ?? searchParams.get("gameId");
  const { gameState } = useGameState(activeGameId);

  // Create game on mount (only if no gameId provided)
  useEffect(() => {
    if (!user || activeGameId) return;

    const createGame = async () => {
      try {
        const res = await fetch("/api/game/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: user.id,
            difficulty,
            botMode,
          }),
        });

        if (!res.ok) {
          throw new Error("Failed to create game");
        }

        const data = await res.json();
        setGameId(data.gameId);
        setCode(data.conflictedCode);
        setCreating(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to create game");
        setCreating(false);
      }
    };

    createGame();
  }, [user, difficulty, botMode, activeGameId]);

  // Fetch initial code for pre-created games (from URL gameId)
  useEffect(() => {
    if (!gameState || code || !activeGameId) return;
    // When we have gameState but no code yet (PvP/room mode), set initial code
    // We'll get it from the first poll response - need to fetch it
    if (gameState.state) {
      // For PvP games, we need to fetch the initial code
      fetch(`/api/game/state?gameId=${activeGameId}&includeCode=true`)
        .then((r) => r.json())
        .then((d) => {
          if (d.conflictedCode && !code) {
            setCode(d.conflictedCode);
          }
        })
        .catch(() => {});
    }
  }, [gameState, code, activeGameId]);

  // Countdown timer
  useEffect(() => {
    if (!gameState || gameState.state !== "countdown") return;

    const timeoutId = window.setTimeout(() => setCountdown(3), 0);
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(timer);
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      window.clearTimeout(timeoutId);
      clearInterval(timer);
    };
  }, [gameState]);

  // Start tracking when game goes to playing
  useEffect(() => {
    if (gameState?.state === "playing" && startTimeRef.current === 0) {
      startTimeRef.current = Date.now();
    }
  }, [gameState?.state]);

  // Sync code updates to server (debounced)
  useEffect(() => {
    if (!activeGameId || !user || gameState?.state !== "playing") return;

    const syncCode = async () => {
      const now = Date.now();
      if (now - lastUpdateRef.current < 300) return;
      lastUpdateRef.current = now;

      try {
        await fetch("/api/game/update", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            gameId: activeGameId,
            playerId: user.id,
            code,
            cursor: cursorRef.current,
          }),
        });
      } catch {
        // Silent fail for updates
      }
    };

    const interval = setInterval(syncCode, 500);
    return () => clearInterval(interval);
  }, [code, activeGameId, user, gameState?.state]);

  // Bot tick - simulate bot progress
  useEffect(() => {
    if (!gameState?.botMode || gameState.state !== "playing" || !activeGameId) return;

    const botId = gameState.player1.id === user?.id 
      ? gameState.player2.id 
      : gameState.player1.id;

    const tick = async () => {
      const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
      try {
        await fetch("/api/game/bot-tick", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ gameId: activeGameId, botId, elapsedSeconds: elapsed }),
        });
      } catch {
        // Silent fail
      }
    };

    const interval = setInterval(tick, 2000);
    return () => clearInterval(interval);
  }, [gameState?.botMode, gameState?.state, gameState?.player1.id, gameState?.player2.id, activeGameId, user?.id]);

  // Handle opponent power-up effects on us
  useEffect(() => {
    if (!gameState || !user) return;

    const activeEffects = gameState.powerUpEffects.filter(
      (e) => Date.now() < e.expiresAt
    );

    const opponent = gameState.player1.id === user.id 
      ? gameState.player2 
      : gameState.player1;

    // Check for new power-ups used by opponent
    const newPowerUps = opponent.powerUpsUsed.filter(
      (p) => !opponentPowerUps.includes(p)
    );

    if (newPowerUps.length > 0) {
      window.setTimeout(() => {
        setOpponentPowerUps(opponent.powerUpsUsed);
      }, 0);

      // Apply visual effects
      newPowerUps.forEach((type) => {
        if (type === "force-push") {
          setIsFrozen(true);
          setShowPowerUpNotification("🚀 Force Push! Editor frozen for 8s");
          setTimeout(() => {
            setIsFrozen(false);
            setShowPowerUpNotification(null);
          }, 8000);
        } else if (type === "blame") {
          setIsLagging(true);
          setShowPowerUpNotification("🗣️ Blame! Lag for 5s");
          setTimeout(() => {
            setIsLagging(false);
            setShowPowerUpNotification(null);
          }, 5000);
        } else if (type === "nuke") {
          // Reset to conflicted code
          setCode((prev) => {
            // In a real implementation, we'd fetch the original conflicted code
            return prev;
          });
          setShowPowerUpNotification("💥 Nuke! Your edits were reverted");
          setTimeout(() => setShowPowerUpNotification(null), 3000);
        } else if (type === "auto-resolve") {
          setShowPowerUpNotification("🔄 Opponent used Auto-Resolve!");
          setTimeout(() => setShowPowerUpNotification(null), 3000);
        }
      });
    }
  }, [gameState, user, opponentPowerUps]);

  const handleSubmit = async () => {
    if (!activeGameId || !user || !gameState || gameState.state !== "playing") return;

    // Check for conflict markers
    if (code.includes("<<<<<<<") || code.includes(">>>>>>>")) {
      alert("⚠️ Your code still contains conflict markers!");
      return;
    }

    if (code.includes("=======") && !code.includes("===")) {
      // Check if it's actually a separator (=== is valid JS)
      const separatorRegex = /^=======\s*$/m;
      if (separatorRegex.test(code)) {
        alert("⚠️ Your code still contains conflict markers!");
        return;
      }
    }

    try {
      const res = await fetch("/api/game/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameId,
          playerId: user.id,
          code,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error || "Failed to submit");
      }
    } catch (err) {
      alert("Network error. Try again.");
    }
  };

  const handleCursorChange = (cursor: { lineNumber: number; column: number }) => {
    cursorRef.current = cursor;
  };

  const handleCodeChange = (newCode: string) => {
    if (isFrozen || isLagging) return;
    if (isLagging) {
      // Simulate lag
      setTimeout(() => setCode(newCode), 500);
    } else {
      setCode(newCode);
    }
  };

  // Loading state
  if (creating) {
    return <GameLoading message="Creating your battle..." />;
  }

  // Error state
  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950">
        <div className="text-center">
          <p className="mb-4 text-4xl">⚠️</p>
          <p className="mb-6 text-slate-400">{error}</p>
          <button
            onClick={() => router.push("/lobby")}
            className="rounded-lg bg-arena-600 px-6 py-3 text-sm font-semibold text-white hover:bg-arena-500"
          >
            Back to Lobby
          </button>
        </div>
      </div>
    );
  }

  // Countdown state
  if (countdown !== null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
        <div className="text-center">
          <div className="mb-6 text-[12rem] font-black leading-none text-arena-400 text-glow">
            {countdown}
          </div>
          <p className="text-xl text-slate-400">Get ready, {user?.username}...</p>
          {gameState && (
            <p className="mt-2 text-sm text-slate-600">
              vs {gameState.player1.id === user?.id 
                ? gameState.player2.username 
                : gameState.player1.username}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (!gameState || !user) {
    return <GameLoading message="Connecting to arena..." />;
  }

  const isFinished = gameState.state === "finished" || gameState.state === "timeout";
  const opponent = gameState.player1.id === user.id 
    ? gameState.player2 
    : gameState.player1;
  const conflictCount = (code.match(/<<<<<<< HEAD/g) || []).length;

  return (
    <div className="flex h-screen flex-col bg-slate-950">
      {/* Game Header */}
      <GameHeader game={gameState} currentUserId={user.id} />

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Editor */}
        <div className="flex flex-1 flex-col">
          <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/30 px-4 py-2">
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-500">
                📝 Challenge: <span className="font-semibold text-slate-300">{gameState.snippetTitle}</span>
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-xs font-medium ${
                conflictCount === 0 ? "text-arena-400" : "text-battle-400"
              }`}>
                {conflictCount === 0 
                  ? "✓ All conflicts resolved" 
                  : `⚠️ ${conflictCount} conflict${conflictCount > 1 ? "s" : ""} remaining`}
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-hidden">
            <CodeEditor
              value={code}
              onChange={handleCodeChange}
              onCursorChange={handleCursorChange}
              readOnly={gameState.state !== "playing"}
              disabled={isFrozen}
              opponentCursor={opponent.cursorPosition}
            />
          </div>

          {/* Submit bar */}
          {gameState.state === "playing" && (
            <div className="flex items-center justify-between border-t border-slate-800 bg-slate-900/30 px-4 py-3">
              <div className="flex items-center gap-3">
                <p className="text-xs text-slate-500">
                  💡 Remove all{" "}
                  <code className="rounded bg-slate-800 px-1.5 py-0.5 text-battle-400">
                    &lt;&lt;&lt;&lt;&lt;&lt;&lt;
                  </code>{" "}
                  markers
                </p>
                <button
                  onClick={() => {
                    const url = `${window.location.origin}/spectate/${gameId}`;
                    navigator.clipboard.writeText(url);
                    alert("✅ Spectate link copied! Share with viewers.");
                  }}
                  className="rounded-md border border-purple-500/30 bg-purple-900/20 px-2 py-1 text-[10px] font-semibold text-purple-300 hover:border-purple-500/50"
                >
                  📺 Copy Spectate Link
                </button>
              </div>
              <button
                onClick={handleSubmit}
                disabled={conflictCount > 0}
                className={`rounded-lg px-6 py-2 text-sm font-bold transition ${
                  conflictCount > 0
                    ? "cursor-not-allowed bg-slate-800 text-slate-600"
                    : "bg-arena-600 text-white shadow-lg shadow-arena-600/30 hover:bg-arena-500"
                }`}
              >
                🚀 Submit Solution
              </button>
            </div>
          )}
        </div>

        {/* Power-ups Sidebar */}
        <div className="w-64 border-l border-slate-800 bg-slate-900/30 overflow-y-auto">
          <PowerUpBar
            gameId={gameId!}
            playerId={user.id}
            disabled={gameState.state !== "playing"}
          />
        </div>
      </div>

      {/* Power-up notifications */}
      {showPowerUpNotification && (
        <div className="fixed bottom-8 left-1/2 z-40 -translate-x-1/2 rounded-xl border border-battle-500/50 bg-battle-500/10 px-6 py-3 text-sm font-semibold text-battle-400 shadow-2xl backdrop-blur-sm animate-pulse">
          {showPowerUpNotification}
        </div>
      )}

      {/* Game result modal */}
      {isFinished && <GameResult game={gameState} currentUserId={user.id} />}
    </div>
  );
}
