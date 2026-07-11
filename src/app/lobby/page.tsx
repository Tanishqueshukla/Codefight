"use client";

import { AuthGuard } from "@/lib/auth-guard";
import { useAuth } from "@/lib/auth-context";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect, useCallback } from "react";
import { useMatchmaking } from "@/hooks/use-matchmaking";

interface Friend {
  id: string;
  username: string;
  elo: number;
  level: number;
  wins: number;
  losses: number;
  isOnline: boolean;
}

interface IncomingRequest {
  id: string;
  username: string;
  elo: number;
}

interface Challenge {
  id: string;
  fromUserId: string;
  fromUsername: string;
  difficulty: "easy" | "medium" | "hard";
  expiresAt: number;
}

export default function LobbyPage() {
  return (
    <AuthGuard>
      <LobbyContent />
    </AuthGuard>
  );
}

function LobbyContent() {
  const { user, logout, refreshUser } = useAuth();
  const router = useRouter();
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [activeTab, setActiveTab] = useState<"play" | "friends" | "challenges">("play");

  // Matchmaking
  const { queued, waitTime, position, error: queueError, joinQueue, leaveQueue } = useMatchmaking(user?.id);

  // Friends
  const [friends, setFriends] = useState<Friend[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<IncomingRequest[]>([]);
  const [outgoingRequestIds, setOutgoingRequestIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);

  // Challenges
  const [incomingChallenges, setIncomingChallenges] = useState<Challenge[]>([]);

  // Rooms
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [createdRoomCode, setCreatedRoomCode] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const fetchFriends = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch(`/api/friends/list?userId=${user.id}`);
      const data = await res.json();
      setFriends(data.friends || []);
      setIncomingRequests(data.incomingRequests || []);
      setOutgoingRequestIds(data.outgoingRequestIds || []);
    } catch {}
  }, [user]);

  const fetchChallenges = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch(`/api/challenges/list?userId=${user.id}&direction=incoming`);
      const data = await res.json();
      setIncomingChallenges(data.challenges || []);
    } catch {}
  }, [user]);

  useEffect(() => {
    if (!user) return;

    const startupTimeout = window.setTimeout(() => {
      void fetchFriends();
      void fetchChallenges();
    }, 0);

    const interval = window.setInterval(() => {
      void fetchChallenges();
      void fetchFriends();
    }, 5000);

    return () => {
      window.clearTimeout(startupTimeout);
      window.clearInterval(interval);
    };
  }, [user, fetchFriends, fetchChallenges]);

  const handleQuickMatch = () => {
    joinQueue();
  };

  const handleBotMatch = () => {
    router.push(`/game?difficulty=${difficulty}&bot=true`);
  };

  const handleSearch = async (q: string) => {
    setSearchQuery(q);
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    try {
      const res = await fetch(`/api/friends/search?q=${q}&userId=${user?.id}`);
      const data = await res.json();
      setSearchResults(data.users || []);
    } catch {}
  };

  const handleAddFriend = async (targetId: string) => {
    if (!user) return;
    try {
      await fetch("/api/friends/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, targetUserId: targetId }),
      });
      setSearchResults([]);
      setSearchQuery("");
      fetchFriends();
    } catch {}
  };

  const handleAcceptRequest = async (requesterId: string) => {
    if (!user) return;
    try {
      await fetch("/api/friends/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, requesterId, action: "accept" }),
      });
      fetchFriends();
    } catch {}
  };

  const handleDeclineRequest = async (requesterId: string) => {
    if (!user) return;
    try {
      await fetch("/api/friends/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, requesterId, action: "decline" }),
      });
      fetchFriends();
    } catch {}
  };

  const handleChallengeFriend = async (friendId: string) => {
    if (!user) return;
    try {
      const res = await fetch("/api/challenges/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromUserId: user.id,
          toUserId: friendId,
          difficulty,
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert(`⚔️ Challenge sent!`);
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch {}
  };

  const handleAcceptChallenge = async (challengeId: string) => {
    if (!user) return;
    try {
      const res = await fetch("/api/challenges/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, challengeId, action: "accept" }),
      });
      const data = await res.json();
      if (data.success && data.gameId) {
        router.push(`/game?gameId=${data.gameId}`);
      }
    } catch {}
  };

  const handleDeclineChallenge = async (challengeId: string) => {
    if (!user) return;
    try {
      await fetch("/api/challenges/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, challengeId, action: "decline" }),
      });
      fetchChallenges();
    } catch {}
  };

  const handleCreateRoom = async () => {
    if (!user) return;
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          action: "create",
          difficulty,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setCreatedRoomCode(data.roomCode);
      }
    } catch {}
  };

  const handleJoinRoom = async () => {
    if (!user || !roomCodeInput) return;
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          action: "join",
          roomCode: roomCodeInput.toUpperCase(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Failed to join");
        return;
      }
      if (data.room && data.room.playerCount >= 2) {
        // Start the game - in a real implementation, would navigate to game
        alert(`Room full! Starting game...`);
      } else {
        alert(`Joined room! Waiting for another player...`);
      }
    } catch {
      alert("Failed to join room");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      {/* Nav */}
      <nav className="border-b border-slate-800/50 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl">⚔️</span>
            <span className="text-lg font-bold text-white">
              Merge<span className="text-arena-400">Conflict</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/leaderboard"
              className="text-sm text-slate-400 transition hover:text-white"
            >
              🏆 Leaderboard
            </Link>
            <Link
              href={`/player/${user?.username}`}
              className="text-sm text-slate-400 transition hover:text-white"
            >
              👤 Profile
            </Link>
            <Link
              href="/streamer"
              className="rounded-lg border border-purple-500/30 bg-purple-900/20 px-3 py-1.5 text-xs font-semibold text-purple-300 transition hover:border-purple-500/50"
            >
              📺 Streamer
            </Link>
            <div className="flex items-center gap-3 border-l border-slate-800 pl-4">
              <div className="text-right">
                <p className="text-sm font-semibold text-white">{user?.username}</p>
                <p className="text-xs text-arena-400">{user?.elo} ELO</p>
              </div>
              <button
                onClick={logout}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-400 transition hover:border-slate-600 hover:text-white"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main */}
      <main className="mx-auto max-w-5xl px-6 py-8">
        <h1 className="mb-6 text-center text-3xl font-bold text-white">The Arena</h1>

        {/* Tabs */}
        <div className="mb-6 flex justify-center gap-2">
          <button
            onClick={() => setActiveTab("play")}
            className={`rounded-lg px-6 py-2 text-sm font-semibold transition ${
              activeTab === "play"
                ? "bg-arena-600 text-white"
                : "border border-slate-700 text-slate-400 hover:border-slate-600"
            }`}
          >
            🎮 Play
          </button>
          <button
            onClick={() => setActiveTab("friends")}
            className={`relative rounded-lg px-6 py-2 text-sm font-semibold transition ${
              activeTab === "friends"
                ? "bg-arena-600 text-white"
                : "border border-slate-700 text-slate-400 hover:border-slate-600"
            }`}
          >
            👥 Friends
            {incomingRequests.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-battle-500 text-[10px] font-bold text-white">
                {incomingRequests.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("challenges")}
            className={`relative rounded-lg px-6 py-2 text-sm font-semibold transition ${
              activeTab === "challenges"
                ? "bg-arena-600 text-white"
                : "border border-slate-700 text-slate-400 hover:border-slate-600"
            }`}
          >
            ⚔️ Challenges
            {incomingChallenges.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-git-400 text-[10px] font-bold text-slate-900">
                {incomingChallenges.length}
              </span>
            )}
          </button>
        </div>

        {/* PLAY TAB */}
        {activeTab === "play" && (
          <div className="space-y-6">
            {/* Difficulty selector */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
              <label className="mb-3 block text-sm font-semibold text-slate-300">
                Difficulty
              </label>
              <div className="flex gap-2">
                {(["easy", "medium", "hard"] as const).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium capitalize transition ${
                      difficulty === d
                        ? d === "easy"
                          ? "bg-arena-600 text-white"
                          : d === "medium"
                            ? "bg-git-500 text-white"
                            : "bg-battle-500 text-white"
                        : "border border-slate-700 text-slate-400 hover:border-slate-600"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {/* Quick Match - Real PvP */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8">
                <h2 className="mb-2 text-xl font-bold text-white">⚡ Quick Match</h2>
                <p className="mb-6 text-sm text-slate-400">
                  Fight a real opponent at your ELO level
                </p>

                {queued ? (
                  <div className="rounded-xl border border-arena-800/50 bg-arena-900/20 p-6">
                    <div className="flex flex-col items-center gap-3">
                      <div className="h-10 w-10 animate-spin rounded-full border-3 border-arena-500 border-t-transparent" />
                      <p className="text-sm font-medium text-arena-400">
                        Searching for opponent...
                      </p>
                      <div className="text-center text-xs text-slate-500">
                        <div>⏱️ Wait: {waitTime}s</div>
                        <div>Position: #{position}</div>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full animate-pulse rounded-full bg-arena-500"
                          style={{ width: `${Math.min(100, waitTime * 5)}%` }}
                        />
                      </div>
                      <button
                        onClick={leaveQueue}
                        className="text-xs text-slate-500 transition hover:text-slate-400"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={handleQuickMatch}
                    className="w-full rounded-xl bg-arena-600 px-6 py-4 text-lg font-bold text-white shadow-lg shadow-arena-600/30 transition hover:bg-arena-500 hover:shadow-arena-500/40"
                  >
                    🔍 Find Match
                  </button>
                )}

                {queueError && (
                  <p className="mt-3 text-center text-xs text-battle-400">{queueError}</p>
                )}
              </div>

              {/* Bot Practice */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8">
                <h2 className="mb-2 text-xl font-bold text-white">🤖 vs Bot</h2>
                <p className="mb-6 text-sm text-slate-400">
                  Practice against GitBot AI
                </p>
                <button
                  onClick={handleBotMatch}
                  className="w-full rounded-xl border border-slate-700 px-6 py-4 text-lg font-bold text-white transition hover:border-slate-600 hover:bg-slate-800/50"
                >
                  ⚡ Start Practice
                </button>
              </div>
            </div>

            {/* Private Rooms */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8">
              <h2 className="mb-4 text-xl font-bold text-white">🔗 Private Room</h2>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="mb-3 text-sm text-slate-400">Create a new room</p>
                  <button
                    onClick={handleCreateRoom}
                    className="w-full rounded-lg bg-slate-800 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
                  >
                    🔑 Create Room
                  </button>
                  {createdRoomCode && (
                    <div className="mt-3 rounded-lg border border-arena-700/50 bg-arena-900/20 p-3">
                      <p className="text-xs text-arena-400">Share this code:</p>
                      <p className="mt-1 font-mono text-xl font-bold text-white">
                        {createdRoomCode}
                      </p>
                    </div>
                  )}
                </div>
                <div>
                  <p className="mb-3 text-sm text-slate-400">Join existing room</p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={roomCodeInput}
                      onChange={(e) => setRoomCodeInput(e.target.value)}
                      placeholder="ABC123"
                      maxLength={6}
                      className="flex-1 rounded-lg border border-slate-700 bg-slate-800/50 px-4 py-3 font-mono text-white placeholder-slate-500 outline-none transition focus:border-arena-500 uppercase"
                    />
                    <button
                      onClick={handleJoinRoom}
                      className="rounded-lg bg-arena-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-arena-500"
                    >
                      Join
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* FRIENDS TAB */}
        {activeTab === "friends" && (
          <div className="space-y-6">
            {/* Search */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
              <h3 className="mb-3 text-sm font-semibold text-slate-300">Find Players</h3>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search by username..."
                className="w-full rounded-lg border border-slate-700 bg-slate-800/50 px-4 py-3 text-white placeholder-slate-500 outline-none focus:border-arena-500"
              />
              {searchResults.length > 0 && (
                <div className="mt-3 space-y-2">
                  {searchResults.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/50 p-3"
                    >
                      <div>
                        <Link
                          href={`/player/${u.username}`}
                          className="font-semibold text-white hover:text-arena-400"
                        >
                          {u.username}
                        </Link>
                        <p className="text-xs text-slate-500">{u.elo} ELO • Lvl {u.level}</p>
                      </div>
                      <button
                        onClick={() => handleAddFriend(u.id)}
                        disabled={outgoingRequestIds.includes(u.id)}
                        className="rounded-lg bg-arena-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-arena-500 disabled:bg-slate-700 disabled:text-slate-500"
                      >
                        {outgoingRequestIds.includes(u.id) ? "Pending" : "+ Friend"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Incoming Requests */}
            {incomingRequests.length > 0 && (
              <div className="rounded-2xl border border-git-700/50 bg-slate-900/60 p-6">
                <h3 className="mb-3 text-sm font-semibold text-git-400">
                  📬 Friend Requests ({incomingRequests.length})
                </h3>
                <div className="space-y-2">
                  {incomingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/50 p-3"
                    >
                      <div>
                        <Link
                          href={`/player/${req.username}`}
                          className="font-semibold text-white hover:text-arena-400"
                        >
                          {req.username}
                        </Link>
                        <p className="text-xs text-slate-500">{req.elo} ELO</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleAcceptRequest(req.id)}
                          className="rounded-lg bg-arena-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-arena-500"
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => handleDeclineRequest(req.id)}
                          className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-400 hover:border-slate-600"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Friends List */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
              <h3 className="mb-3 text-sm font-semibold text-slate-300">
                👥 Friends ({friends.length})
              </h3>
              {friends.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  No friends yet. Search players above to add some!
                </p>
              ) : (
                <div className="space-y-2">
                  {friends.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/50 p-3"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`h-2 w-2 rounded-full ${
                            f.isOnline ? "bg-arena-500" : "bg-slate-600"
                          }`}
                        />
                        <div>
                          <Link
                            href={`/player/${f.username}`}
                            className="font-semibold text-white hover:text-arena-400"
                          >
                            {f.username}
                          </Link>
                          <p className="text-xs text-slate-500">
                            {f.elo} ELO • Lvl {f.level} • {f.wins}W/{f.losses}L
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleChallengeFriend(f.id)}
                          className="rounded-lg bg-battle-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-battle-500"
                        >
                          ⚔️ Challenge
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* CHALLENGES TAB */}
        {activeTab === "challenges" && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
            <h3 className="mb-4 text-lg font-bold text-white">⚔️ Incoming Challenges</h3>
            {incomingChallenges.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-4xl">💤</p>
                <p className="mt-3 text-sm text-slate-500">No active challenges</p>
                <p className="mt-1 text-xs text-slate-600">
                  Challenge a friend from the Friends tab!
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {incomingChallenges.map((c) => {
                  const secondsLeft = Math.max(
                    0,
                    Math.floor((c.expiresAt - now) / 1000)
                  );
                  return (
                    <div
                      key={c.id}
                      className="rounded-xl border border-git-700/50 bg-gradient-to-r from-battle-900/30 to-git-900/30 p-5"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-slate-400">
                            <span className="font-bold text-white">{c.fromUsername}</span>{" "}
                            challenged you!
                          </p>
                          <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
                            <span>
                              Difficulty:{" "}
                              <span
                                className={`font-semibold capitalize ${
                                  c.difficulty === "easy"
                                    ? "text-arena-400"
                                    : c.difficulty === "medium"
                                      ? "text-git-400"
                                      : "text-battle-400"
                                }`}
                              >
                                {c.difficulty}
                              </span>
                            </span>
                            <span>⏰ {secondsLeft}s left</span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleAcceptChallenge(c.id)}
                            className="rounded-lg bg-arena-600 px-4 py-2 text-sm font-bold text-white hover:bg-arena-500"
                          >
                            ⚔️ Accept
                          </button>
                          <button
                            onClick={() => handleDeclineChallenge(c.id)}
                            className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-400 hover:border-slate-600"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Stats */}
        <div className="mt-8 rounded-2xl border border-slate-800 bg-slate-900/60 p-8">
          <h2 className="mb-6 text-lg font-bold text-white">📊 Your Stats</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-center">
              <p className="text-2xl font-bold text-white">{user?.wins || 0}</p>
              <p className="text-xs text-slate-500">Wins</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-center">
              <p className="text-2xl font-bold text-white">{user?.losses || 0}</p>
              <p className="text-xs text-slate-500">Losses</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-center">
              <p className="text-2xl font-bold text-arena-400">{user?.elo || 1000}</p>
              <p className="text-xs text-slate-500">ELO</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-center">
              <p className="text-2xl font-bold text-git-400">
                Lvl {user?.level || 1}
              </p>
              <p className="text-xs text-slate-500">Level</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-center">
              <p className="text-2xl font-bold text-battle-400">
                🔥 {user?.winStreak || 0}
              </p>
              <p className="text-xs text-slate-500">Streak</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
