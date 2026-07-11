"use client";

import { useEffect, useState, useRef, useCallback } from "react";

interface ChatMessage {
  id: string;
  username: string;
  color: string;
  text: string;
  timestamp: number;
  isVote?: boolean;
  powerUpType?: string;
  targetPlayer?: string;
}

interface TwitchChatProps {
  gameId: string;
  player1Id: string;
  player2Id: string;
  player1Name: string;
  player2Name: string;
  disabled?: boolean;
}

const VIEWER_NAMES = [
  "git_guru", "merge_master", "code_ninja", "dev_slayer", "syntax_queen",
  "bug_hunter", "push_force", "stash_king", "rebase_god", "clone_wars",
  "fetch_frenzy", "commit_hero", "branch_boss", "pull_request", "cherry_pick",
  "refactor_pro", "debug_demon", "compile_king", "lint_lord", "stack_trace",
];

const VIEWER_COLORS = [
  "#FF4500", "#FF69B4", "#00FF7F", "#1E90FF", "#FFD700",
  "#9370DB", "#20B2AA", "#FF1493", "#00CED1", "#FF8C00",
];

const POWER_UP_COMMANDS = {
  "auto-resolve": { icon: "🔄", desc: "Auto-fix 1 conflict" },
  blame: { icon: "🗣️", desc: "Lag opponent 5s" },
  nuke: { icon: "💥", desc: "Delete edits" },
  "force-push": { icon: "🚀", desc: "Freeze 8s" },
  rebase: { icon: "🔀", desc: "Easier conflicts" },
  stash: { icon: "📦", desc: "Hide 2 lines" },
};

const BOT_MESSAGES = [
  "Let's gooo! 🔥",
  "This match is INSANE",
  "OMG that conflict",
  "EZ Clap",
  "Kreygasm",
  "PogChamp",
  "gg",
  "LUL",
  "HYPERS",
  "KEKW",
  "First time?",
  "Big brain move",
  "This is git war",
  "monkaS",
  "PepeLaugh",
];

export default function TwitchChat({
  gameId,
  player1Id,
  player2Id,
  player1Name,
  player2Name,
  disabled,
}: TwitchChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [viewerName] = useState(() => 
    VIEWER_NAMES[Math.floor(Math.random() * VIEWER_NAMES.length)]
  );
  const [viewerColor] = useState(() =>
    VIEWER_COLORS[Math.floor(Math.random() * VIEWER_COLORS.length)]
  );
  const chatRef = useRef<HTMLDivElement>(null);

  const addMessage = useCallback((msg: ChatMessage) => {
    setMessages((prev) => [...prev.slice(-50), msg]); // Keep last 50
  }, []);

  const sendVote = useCallback(async (voter: string, powerUp: string, targetId: string) => {
    try {
      await fetch("/api/twitch/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          matchId: gameId,
          viewerName: voter,
          powerUpType: powerUp,
          targetPlayerId: targetId,
        }),
      });
    } catch {
      // ignore
    }
  }, [gameId]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [messages]);

  // Simulate incoming chat messages
  useEffect(() => {
    if (disabled) return;
    
    const interval = setInterval(() => {
      // 30% chance of a vote command, 70% random chatter
      if (Math.random() < 0.3) {
        const powerUps = Object.keys(POWER_UP_COMMANDS);
        const powerUp = powerUps[Math.floor(Math.random() * powerUps.length)];
        const target = Math.random() < 0.5 ? player1Name : player2Name;
        const voter = VIEWER_NAMES[Math.floor(Math.random() * VIEWER_NAMES.length)];
        const color = VIEWER_COLORS[Math.floor(Math.random() * VIEWER_COLORS.length)];
        
        addMessage({
          id: crypto.randomUUID(),
          username: voter,
          color,
          text: `!${powerUp} @${target}`,
          timestamp: Date.now(),
          isVote: true,
          powerUpType: powerUp,
          targetPlayer: target,
        });
        
        // Send vote to server
        sendVote(voter, powerUp, target === player1Name ? player1Id : player2Id);
      } else {
        const msg = BOT_MESSAGES[Math.floor(Math.random() * BOT_MESSAGES.length)];
        const chatter = VIEWER_NAMES[Math.floor(Math.random() * VIEWER_NAMES.length)];
        const color = VIEWER_COLORS[Math.floor(Math.random() * VIEWER_COLORS.length)];
        
        addMessage({
          id: crypto.randomUUID(),
          username: chatter,
          color,
          text: msg,
          timestamp: Date.now(),
        });
      }
    }, Math.random() * 3000 + 1500); // every 1.5-4.5s

    return () => clearInterval(interval);
  }, [addMessage, disabled, player1Name, player2Name, player1Id, player2Id, sendVote]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || disabled) return;

    const text = inputValue.trim();
    
    // Check if it's a vote command
    const voteMatch = text.match(/^!(\S+)\s*@(\S+)/);
    if (voteMatch) {
      const [, powerUp, target] = voteMatch;
      if (POWER_UP_COMMANDS[powerUp as keyof typeof POWER_UP_COMMANDS]) {
        const targetId = target === player1Name ? player1Id : player2Id;
        await sendVote(viewerName, powerUp, targetId);
      }
    }

    addMessage({
      id: crypto.randomUUID(),
      username: viewerName,
      color: viewerColor,
      text,
      timestamp: Date.now(),
      isVote: !!voteMatch,
    });
    
    setInputValue("");
  };

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-gradient-to-r from-purple-900/30 to-slate-900 p-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">💬</span>
          <span className="text-sm font-bold text-white">Twitch Chat</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
          <span className="text-xs text-slate-400">LIVE</span>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={chatRef}
        className="flex-1 space-y-2 overflow-y-auto p-3 text-sm"
      >
        {messages.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-600">
            No messages yet. Be the first!
          </p>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="break-words">
              <span className="font-bold" style={{ color: msg.color }}>
                {msg.username}
              </span>
              <span className="text-slate-400">: </span>
              <span
                className={
                  msg.isVote
                    ? "rounded bg-git-900/30 px-1.5 py-0.5 text-git-300"
                    : "text-slate-200"
                }
              >
                {msg.text}
              </span>
            </div>
          ))
        )}
      </div>

      {/* Commands Help */}
      <div className="border-t border-slate-800 bg-slate-900/50 p-2">
        <p className="text-[10px] text-slate-500">
          💡 Vote:{" "}
          <code className="text-git-400">!powerup @player</code> — needs 5 votes to trigger
        </p>
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="flex border-t border-slate-800">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder={
            disabled
              ? "Chat disabled..."
              : "Send a message..."
          }
          disabled={disabled}
          className="flex-1 bg-transparent px-3 py-3 text-sm text-white placeholder-slate-600 outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={disabled || !inputValue.trim()}
          className="bg-purple-600 px-4 text-xs font-bold text-white transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-600"
        >
          Chat
        </button>
      </form>
    </div>
  );
}
