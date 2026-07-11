"use client";

import { SpectateData } from "@/hooks/use-spectate";
import { useEffect, useState } from "react";

interface StreamOverlayProps {
  data: SpectateData;
  transparent?: boolean;
}

export default function StreamOverlay({ data, transparent = true }: StreamOverlayProps) {
  const [remainingSeconds, setRemainingSeconds] = useState(data.timerDuration);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (data.state !== "playing" || !data.startedAt) return;

    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - data.startedAt!) / 1000);
      setRemainingSeconds(Math.max(0, data.timerDuration - elapsed));
      setNow(Date.now());
    }, 200);

    return () => clearInterval(timer);
  }, [data.state, data.startedAt, data.timerDuration]);

  useEffect(() => {
    const clockTimer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(clockTimer);
  }, []);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  const p1Progress = (data.player1.resolvedConflicts / data.totalConflicts) * 100;
  const p2Progress = (data.player2.resolvedConflicts / data.totalConflicts) * 100;
  const isLowTime = remainingSeconds <= 30;

  return (
    <div
      className={`${
        transparent ? "bg-transparent" : "bg-slate-950"
      } flex h-full flex-col`}
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      {/* Top Bar: Players + Timer */}
      <div className="flex items-stretch justify-between gap-4 p-4">
        {/* Player 1 */}
        <div className="flex-1 rounded-2xl border-2 border-arena-500/50 bg-slate-950/80 p-4 backdrop-blur-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-arena-600 text-lg font-black text-white ring-2 ring-arena-400">
                {data.player1.username[0].toUpperCase()}
              </div>
              <div>
                <p className="text-xl font-bold text-white">
                  {data.player1.username}
                </p>
                <p className="text-xs text-arena-300">
                  {data.player1.elo} ELO
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-3xl font-black tabular-nums text-arena-400">
                {data.player1.resolvedConflicts}
                <span className="text-lg text-slate-500">
                  /{data.totalConflicts}
                </span>
              </p>
              <p className="text-[10px] uppercase tracking-wider text-slate-500">
                Resolved
              </p>
            </div>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-arena-500 to-arena-400 transition-all duration-500"
              style={{ width: `${p1Progress}%` }}
            />
          </div>
          {data.player1.submitted && (
            <p className="mt-2 text-center text-sm font-bold text-git-400">
              ✓ SUBMITTED
            </p>
          )}
        </div>

        {/* Timer */}
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-slate-700 bg-slate-950/80 px-6 backdrop-blur-md">
          <p
            className={`font-mono text-5xl font-black tabular-nums ${
              isLowTime ? "text-glow-red text-battle-400" : "text-white"
            }`}
          >
            {formatTime(remainingSeconds)}
          </p>
          <p className="mt-1 text-[10px] uppercase tracking-widest text-slate-500">
            {data.state === "playing" ? "remaining" : data.state}
          </p>
          <p className="mt-1 text-[10px] text-slate-600">
            👁️ {data.spectatorCount} watching
          </p>
        </div>

        {/* Player 2 */}
        <div className="flex-1 rounded-2xl border-2 border-battle-500/50 bg-slate-950/80 p-4 backdrop-blur-md">
          <div className="flex items-center justify-between">
            <div className="text-left">
              <p className="text-3xl font-black tabular-nums text-battle-400">
                {data.player2.resolvedConflicts}
                <span className="text-lg text-slate-500">
                  /{data.totalConflicts}
                </span>
              </p>
              <p className="text-[10px] uppercase tracking-wider text-slate-500">
                Resolved
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-xl font-bold text-white">
                  {data.player2.username}
                </p>
                <p className="text-xs text-battle-300">
                  {data.player2.elo} ELO
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-battle-600 text-lg font-black text-white ring-2 ring-battle-400">
                {data.player2.username[0].toUpperCase()}
              </div>
            </div>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-battle-500 to-battle-400 transition-all duration-500"
              style={{ width: `${p2Progress}%` }}
            />
          </div>
          {data.player2.submitted && (
            <p className="mt-2 text-center text-sm font-bold text-battle-400">
              ✓ SUBMITTED
            </p>
          )}
        </div>
      </div>

      {/* Code View: Split screen */}
      <div className="grid flex-1 grid-cols-2 gap-4 px-4 pb-4">
        {/* Player 1 Code */}
        <div className="rounded-2xl border-2 border-arena-500/30 bg-slate-950/90 p-4 backdrop-blur-md">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-bold text-arena-400">
              {data.player1.username}&apos;s Code
            </p>
            <div className="flex items-center gap-1 text-xs text-slate-500">
              <span>📍</span>
              <span>
                Ln {data.player1.cursorPosition.lineNumber}:
                {data.player1.cursorPosition.column}
              </span>
            </div>
          </div>
          <pre className="h-full max-h-[500px] overflow-auto rounded-lg bg-slate-900/60 p-3 font-mono text-xs text-slate-300">
            <code>
              {highlightConflicts(data.player1.currentCode)}
            </code>
          </pre>
        </div>

        {/* Player 2 Code */}
        <div className="rounded-2xl border-2 border-battle-500/30 bg-slate-950/90 p-4 backdrop-blur-md">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-bold text-battle-400">
              {data.player2.username}&apos;s Code
            </p>
            <div className="flex items-center gap-1 text-xs text-slate-500">
              <span>📍</span>
              <span>
                Ln {data.player2.cursorPosition.lineNumber}:
                {data.player2.cursorPosition.column}
              </span>
            </div>
          </div>
          <pre className="h-full max-h-[500px] overflow-auto rounded-lg bg-slate-900/60 p-3 font-mono text-xs text-slate-300">
            <code>
              {highlightConflicts(data.player2.currentCode)}
            </code>
          </pre>
        </div>
      </div>

      {/* Bottom Bar: Active Effects */}
      {data.powerUpEffects.length > 0 && (
        <div className="flex items-center justify-center gap-3 bg-slate-950/80 p-3 backdrop-blur-md">
          <span className="text-xs font-bold text-git-400">⚡ ACTIVE:</span>
          {data.powerUpEffects.map((effect, i) => {
            const remaining = Math.max(
              0,
              Math.ceil((effect.expiresAt - now) / 1000)
            );
            const playerName =
              effect.playerId === data.player1.id
                ? data.player1.username
                : data.player2.username;
            return (
              <div
                key={i}
                className="rounded-full border border-git-500/50 bg-git-900/30 px-4 py-1 text-xs font-semibold text-git-300"
              >
                {effect.type.toUpperCase()} by {playerName} ({remaining}s)
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Highlight conflict markers in code
function highlightConflicts(code: string): React.ReactNode {
  if (!code) return "";
  
  const lines = code.split("\n");
  return lines.map((line, i) => {
    const isMarker =
      line.startsWith("<<<<<<<") ||
      line === "=======" ||
      line.startsWith(">>>>>>>");
    return (
      <span key={i}>
        {isMarker ? (
          <span className="bg-red-900/40 text-red-400 font-bold">{line}</span>
        ) : (
          line
        )}
        {"\n"}
      </span>
    );
  });
}
