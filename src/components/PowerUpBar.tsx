"use client";

import { useState, useEffect, useCallback } from "react";

interface PowerUp {
  key: string;
  type: string;
  name: string;
  icon: string;
  description: string;
  shortcut: string;
  cost: number;
}

const POWER_UPS: PowerUp[] = [
  {
    key: "1",
    type: "auto-resolve",
    name: "Auto-Resolve",
    icon: "🔄",
    description: "Fix 1 conflict for you",
    shortcut: "1",
    cost: 50,
  },
  {
    key: "2",
    type: "blame",
    name: "Blame Teammate",
    icon: "🗣️",
    description: "Lag opponent 5s",
    shortcut: "2",
    cost: 75,
  },
  {
    key: "3",
    type: "nuke",
    name: "Nuke Their Changes",
    icon: "💥",
    description: "Delete opponent's edits",
    shortcut: "3",
    cost: 100,
  },
  {
    key: "4",
    type: "force-push",
    name: "Force Push",
    icon: "🚀",
    description: "Freeze opponent 8s",
    shortcut: "4",
    cost: 60,
  },
  {
    key: "5",
    type: "rebase",
    name: "Rebase",
    icon: "🔀",
    description: "Easier conflicts for you",
    shortcut: "5",
    cost: 80,
  },
  {
    key: "6",
    type: "stash",
    name: "Stash",
    icon: "📦",
    description: "Hide 2 lines from opponent",
    shortcut: "6",
    cost: 40,
  },
];

interface PowerUpBarProps {
  gameId: string;
  playerId: string;
  disabled?: boolean;
  onActivate?: (type: string) => void;
}

export default function PowerUpBar({ gameId, playerId, disabled, onActivate }: PowerUpBarProps) {
  const [cooldowns, setCooldowns] = useState<Record<string, number>>({});
  const [activating, setActivating] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setCooldowns((prev) => {
        const now = Date.now();
        const updated = { ...prev };
        for (const key in updated) {
          if (updated[key] <= now) {
            delete updated[key];
          }
        }
        return updated;
      });
    }, 100);
    const clockTimer = setInterval(() => setNow(Date.now()), 250);
    return () => {
      clearInterval(timer);
      clearInterval(clockTimer);
    };
  }, []);

  const handleActivate = useCallback(async (powerUp: PowerUp) => {
    if (cooldowns[powerUp.type]) return;
    
    setActivating(powerUp.type);
    setMessage(null);

    try {
      const res = await fetch("/api/game/powerup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameId,
          playerId,
          powerUpType: powerUp.type,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage({ text: data.error || "Failed", type: "error" });
        return;
      }

      // Set cooldown (15 seconds)
      setCooldowns((prev) => ({
        ...prev,
        [powerUp.type]: Date.now() + 15000,
      }));

      setMessage({ text: `${powerUp.icon} ${powerUp.name} activated!`, type: "success" });
      onActivate?.(powerUp.type);

      setTimeout(() => setMessage(null), 2500);
    } catch (error) {
      setMessage({ text: "Network error", type: "error" });
    } finally {
      setActivating(null);
    }
  }, [cooldowns, gameId, onActivate, playerId]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (disabled) return;
      const powerUp = POWER_UPS.find((p) => p.shortcut === e.key);
      if (powerUp && !cooldowns[powerUp.type]) {
        handleActivate(powerUp);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [cooldowns, disabled, handleActivate]);

  return (
    <div className="flex flex-col gap-2 p-4">
      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
        ⚡ Power-Ups
      </h3>

      <div className="space-y-2">
        {POWER_UPS.map((pu) => {
          const cooldownEnd = cooldowns[pu.type];
          const onCooldown = cooldownEnd && cooldownEnd > now;
          const remaining = onCooldown
            ? Math.ceil((cooldownEnd! - now) / 1000)
            : 0;
          const isActivating = activating === pu.type;
          const isDisabled = disabled || !!onCooldown || !!activating;

          return (
            <button
              key={pu.type}
              onClick={() => handleActivate(pu)}
              disabled={isDisabled}
              className={`group relative w-full overflow-hidden rounded-lg border p-3 text-left transition-all ${
                isDisabled
                  ? "cursor-not-allowed border-slate-800 bg-slate-900/40 opacity-60"
                  : "border-slate-700 bg-slate-900 hover:border-arena-600/50 hover:bg-slate-800/80"
              } ${isActivating ? "animate-pulse" : ""}`}
            >
              {/* Cooldown overlay */}
              {onCooldown && (
                <div
                  className="absolute inset-0 bg-slate-950/70"
                  style={{
                    width: `${(remaining / 15) * 100}%`,
                    transition: "width 0.1s linear",
                  }}
                />
              )}

              <div className="relative flex items-center gap-3">
                <span className="text-2xl">{pu.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white">
                      {pu.name}
                    </span>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-slate-500">
                      {pu.shortcut}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {onCooldown ? `${remaining}s cooldown` : pu.description}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Status message */}
      {message && (
        <div
          className={`mt-3 rounded-lg border px-3 py-2 text-center text-xs font-medium ${
            message.type === "success"
              ? "border-arena-700/50 bg-arena-900/30 text-arena-400"
              : "border-battle-700/50 bg-battle-900/30 text-battle-400"
          }`}
        >
          {message.text}
        </div>
      )}

      <p className="mt-2 text-center text-[10px] text-slate-600">
        💡 Use number keys 1-6 as shortcuts
      </p>
    </div>
  );
}
