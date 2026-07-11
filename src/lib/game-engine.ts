import { db } from "@/db";
import { matches, users } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { hasRemainingMarkers, countRemainingConflicts } from "./merge-conflict-engine";

export type GameState = "waiting" | "countdown" | "playing" | "submitted" | "judging" | "finished" | "timeout";

export interface PlayerState {
  id: string;
  username: string;
  elo: number;
  currentCode: string;
  cursorPosition: { lineNumber: number; column: number };
  resolvedConflicts: number;
  powerUpsUsed: string[];
  submitted: boolean;
  submissionTime?: number;
  lastUpdate: number;
}

export interface PowerUpEffect {
  type: string;
  playerId: string;
  targetId: string;
  activatedAt: number;
  expiresAt: number;
}

export interface GameInstance {
  id: string;
  state: GameState;
  difficulty: "easy" | "medium" | "hard";
  player1: PlayerState;
  player2: PlayerState;
  player1Id: string;
  player2Id: string;
  initialCode: string;
  conflictedCode: string;
  solutionCode: string;
  totalConflicts: number;
  snippetId: string;
  snippetTitle: string;
  timerDuration: number; // seconds
  startedAt?: number;
  finishedAt?: number;
  winnerId?: string;
  powerUpEffects: PowerUpEffect[];
  botMode: boolean;
  roomCode?: string;
  isPrivate: boolean;
  challengerId?: string; // for challenge games
  acceptedAt?: number; // when both players joined
}

// Challenge system (in-memory)
export interface Challenge {
  id: string;
  fromUserId: string;
  fromUsername: string;
  toUserId: string;
  toUsername: string;
  difficulty: "easy" | "medium" | "hard";
  status: "pending" | "accepted" | "declined" | "expired" | "started";
  gameId?: string;
  createdAt: number;
  expiresAt: number;
}

// In-memory challenge storage
const challenges = new Map<string, Challenge>();

// Room codes -> game ID mapping
const roomCodes = new Map<string, { gameId?: string; hostId: string; joinedIds: Set<string>; difficulty: "easy" | "medium" | "hard" }>();

// In-memory game storage (in production, use Redis)
const games = new Map<string, GameInstance>();
const matchQueue: { userId: string; username: string; elo: number; joinedAt: number }[] = [];

export interface CreateGameOptions {
  player1: PlayerState;
  player2: PlayerState;
  difficulty: "easy" | "medium" | "hard";
  initialCode: string;
  conflictedCode: string;
  solutionCode: string;
  totalConflicts: number;
  snippetId: string;
  snippetTitle: string;
  botMode?: boolean;
  isPrivate?: boolean;
  roomCode?: string;
  challengerId?: string;
  autoStart?: boolean; // if false, wait for explicit start (for rooms)
}

export function createGame(opts: CreateGameOptions): GameInstance {
  const gameId = crypto.randomUUID();
  
  const game: GameInstance = {
    id: gameId,
    state: "waiting",
    difficulty: opts.difficulty,
    player1: opts.player1,
    player2: opts.player2,
    player1Id: opts.player1.id,
    player2Id: opts.player2.id,
    initialCode: opts.initialCode,
    conflictedCode: opts.conflictedCode,
    solutionCode: opts.solutionCode,
    totalConflicts: opts.totalConflicts,
    snippetId: opts.snippetId,
    snippetTitle: opts.snippetTitle,
    timerDuration: opts.difficulty === "easy" ? 120 : opts.difficulty === "medium" ? 150 : 180,
    powerUpEffects: [],
    botMode: opts.botMode || false,
    isPrivate: opts.isPrivate || false,
    roomCode: opts.roomCode,
    challengerId: opts.challengerId,
  };
  
  games.set(gameId, game);
  
  // Auto-start countdown after 2 seconds (for bot/quick match games)
  if (opts.autoStart !== false) {
    setTimeout(() => startCountdown(gameId), 2000);
  }
  
  return game;
}

export function startGameManually(gameId: string) {
  const game = games.get(gameId);
  if (!game || game.state !== "waiting") return;
  startCountdown(gameId);
}

function startCountdown(gameId: string) {
  const game = games.get(gameId);
  if (!game || game.state !== "waiting") return;
  
  game.state = "countdown";
  
  // Start game after 3 seconds
  setTimeout(() => startGame(gameId), 3000);
}

function startGame(gameId: string) {
  const game = games.get(gameId);
  if (!game || game.state !== "countdown") return;
  
  game.state = "playing";
  game.startedAt = Date.now();
  
  // Start game timer
  setTimeout(() => endGameByTimeout(gameId), game.timerDuration * 1000);
}

function endGameByTimeout(gameId: string) {
  const game = games.get(gameId);
  if (!game || game.state !== "playing") return;
  
  game.state = "timeout";
  game.finishedAt = Date.now();
  
  // No winner on timeout
  persistGameResult(game);
}

export function submitSolution(gameId: string, playerId: string, code: string): { success: boolean; error?: string } {
  const game = games.get(gameId);
  if (!game || game.state !== "playing") {
    return { success: false, error: "Game not in playing state" };
  }
  
  const player = playerId === game.player1Id ? game.player1 : game.player2;
  const opponent = playerId === game.player1Id ? game.player2 : game.player1;
  
  if (player.submitted) {
    return { success: false, error: "Already submitted" };
  }
  
  // Check for remaining conflict markers
  if (hasRemainingMarkers(code)) {
    return { success: false, error: "Code still contains conflict markers" };
  }
  
  player.submitted = true;
  player.submissionTime = Date.now();
  player.currentCode = code;
  
  // If opponent already submitted, this player loses (first to submit wins if valid)
  if (opponent.submitted) {
    game.state = "finished";
    game.finishedAt = Date.now();
    game.winnerId = opponent.id;
    persistGameResult(game);
    return { success: true };
  }
  
  // First submission wins (if code is valid)
  game.state = "finished";
  game.finishedAt = Date.now();
  game.winnerId = playerId;
  persistGameResult(game);
  
  return { success: true };
}

export function updateCode(gameId: string, playerId: string, code: string, cursor: { lineNumber: number; column: number }) {
  const game = games.get(gameId);
  if (!game || game.state !== "playing") return;
  
  const player = playerId === game.player1Id ? game.player1 : game.player2;
  player.currentCode = code;
  player.cursorPosition = cursor;
  player.lastUpdate = Date.now();
  player.resolvedConflicts = game.totalConflicts - countRemainingConflicts(code);
}

export function activatePowerUp(gameId: string, playerId: string, powerUpType: string): { success: boolean; error?: string } {
  const game = games.get(gameId);
  if (!game || game.state !== "playing") {
    return { success: false, error: "Game not in playing state" };
  }
  
  const player = playerId === game.player1Id ? game.player1 : game.player2;
  const opponent = playerId === game.player1Id ? game.player2 : game.player1;
  
  // Check cooldown (15 seconds between power-ups)
  const lastPowerUp = player.powerUpsUsed[player.powerUpsUsed.length - 1];
  if (lastPowerUp) {
    const lastUsed = game.powerUpEffects.find(e => e.playerId === playerId && e.type === lastPowerUp);
    if (lastUsed && Date.now() - lastUsed.activatedAt < 15000) {
      return { success: false, error: "Power-up on cooldown" };
    }
  }
  
  const effect: PowerUpEffect = {
    type: powerUpType,
    playerId,
    targetId: opponent.id,
    activatedAt: Date.now(),
    expiresAt: Date.now() + getPowerUpDuration(powerUpType),
  };
  
  game.powerUpEffects.push(effect);
  player.powerUpsUsed.push(powerUpType);
  
  // Apply power-up effect
  applyPowerUpEffect(game, playerId, opponent.id, powerUpType);
  
  return { success: true };
}

function getPowerUpDuration(type: string): number {
  switch (type) {
    case "blame": return 5000;
    case "force-push": return 8000;
    default: return 0;
  }
}

function applyPowerUpEffect(game: GameInstance, playerId: string, targetId: string, type: string) {
  const target = targetId === game.player1Id ? game.player1 : game.player2;
  const player = playerId === game.player1Id ? game.player1 : game.player2;
  
  switch (type) {
    case "auto-resolve":
      // Remove one conflict marker set
      target.currentCode = removeOneConflict(target.currentCode);
      target.resolvedConflicts = game.totalConflicts - countRemainingConflicts(target.currentCode);
      break;
      
    case "nuke":
      // Revert opponent's last 3 edits (simplified: just reset to conflicted code)
      target.currentCode = game.conflictedCode;
      target.resolvedConflicts = 0;
      break;
      
    case "blame":
    case "force-push":
      // Client-side effect (lag/freeze) - handled by frontend
      break;
      
    case "rebase":
      // Simplify conflicts for self (not implemented in this demo)
      break;
      
    case "stash":
      // Hide 2 lines from opponent (not implemented in this demo)
      break;
  }
}

function removeOneConflict(code: string): string {
  const conflictStart = code.indexOf("<<<<<<< HEAD");
  if (conflictStart === -1) return code;
  
  const separator = code.indexOf("=======", conflictStart);
  const conflictEnd = code.indexOf(">>>>>>> incoming", separator);
  
  if (separator === -1 || conflictEnd === -1) return code;
  
  // Keep the HEAD version
  const headContent = code.substring(conflictStart + 12, separator).trim();
  const before = code.substring(0, conflictStart);
  const after = code.substring(conflictEnd + 16);
  
  return before + headContent + after;
}

async function persistGameResult(game: GameInstance) {
  try {
    // Update match record
    await db.insert(matches).values({
      id: game.id,
      snippetId: game.snippetId,
      player1Id: game.player1Id,
      player2Id: game.player2Id,
      winnerId: game.winnerId || null,
      state: game.state,
      difficulty: game.difficulty,
      powerUpsEnabled: true,
      startedAt: game.startedAt ? new Date(game.startedAt) : null,
      finishedAt: game.finishedAt ? new Date(game.finishedAt) : null,
    });
    
    // Update player stats if there's a winner
    if (game.winnerId) {
      const winner = game.winnerId === game.player1Id ? game.player1 : game.player2;
      const loser = game.winnerId === game.player1Id ? game.player2 : game.player1;
      
      // Update winner
      await db
        .update(users)
        .set({
          wins: sql`${users.wins} + 1`,
          elo: sql`${users.elo} + 25`,
          winStreak: sql`${users.winStreak} + 1`,
          xp: sql`${users.xp} + 50`,
          updatedAt: new Date(),
        })
        .where(eq(users.id, winner.id));
      
      // Update loser
      await db
        .update(users)
        .set({
          losses: sql`${users.losses} + 1`,
          elo: sql`GREATEST(0, ${users.elo} - 15)`,
          winStreak: 0,
          xp: sql`${users.xp} + 10`,
          updatedAt: new Date(),
        })
        .where(eq(users.id, loser.id));
      
      // Level up check
      await checkLevelUp(winner.id);
      await checkLevelUp(loser.id);
    }
  } catch (error) {
    console.error("Failed to persist game result:", error);
  }
}

async function checkLevelUp(userId: string) {
  // Simple level up: every 100 XP = 1 level
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return;
  
  const newLevel = Math.floor(user.xp / 100) + 1;
  if (newLevel > user.level) {
    await db.update(users).set({ level: newLevel }).where(eq(users.id, userId));
  }
}

export function getGame(gameId: string): GameInstance | undefined {
  return games.get(gameId);
}

export function getAllGames(): GameInstance[] {
  return Array.from(games.values());
}

export function joinMatchQueue(userId: string, username: string, elo: number) {
  // Remove if already in queue
  const existing = matchQueue.findIndex(q => q.userId === userId);
  if (existing !== -1) matchQueue.splice(existing, 1);
  
  matchQueue.push({ userId, username, elo, joinedAt: Date.now() });
  
  // For now, matchmaking is handled client-side via bot mode
  // Real PvP matchmaking will be implemented in Phase 3
  return null;
}

export function leaveMatchQueue(userId: string) {
  const index = matchQueue.findIndex(q => q.userId === userId);
  if (index !== -1) matchQueue.splice(index, 1);
}

export function getQueueStatus(userId: string): { queued: boolean; waitTime: number; position: number } {
  const entry = matchQueue.find(q => q.userId === userId);
  if (!entry) {
    return { queued: false, waitTime: 0, position: 0 };
  }
  
  const waitTime = Math.floor((Date.now() - entry.joinedAt) / 1000);
  const position = matchQueue.findIndex(q => q.userId === userId) + 1;
  
  return { queued: true, waitTime, position };
}

export function findMatchInQueue(userId: string): {
  matched: boolean;
  gameId?: string;
  opponentId?: string;
  opponentUsername?: string;
} {
  const entry = matchQueue.find(q => q.userId === userId);
  if (!entry) {
    return { matched: false };
  }
  
  // Find opponent within ELO range (±200, widens over time)
  const waitTime = (Date.now() - entry.joinedAt) / 1000;
  const eloRange = Math.min(500, 200 + Math.floor(waitTime / 10) * 50);
  
  const match = matchQueue.find(q =>
    q.userId !== userId &&
    Math.abs(q.elo - entry.elo) <= eloRange
  );
  
  if (match) {
    return {
      matched: true,
      opponentId: match.userId,
      opponentUsername: match.username,
    };
  }
  
  return { matched: false };
}

export function clearQueue(userId: string) {
  const idx = matchQueue.findIndex(q => q.userId === userId);
  if (idx !== -1) matchQueue.splice(idx, 1);
}

// ─── Room System ───

export function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no I, O, 0, 1 for clarity
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  // Ensure unique
  if (roomCodes.has(code)) return generateRoomCode();
  return code;
}

export function createRoom(hostId: string, hostUsername: string, difficulty: "easy" | "medium" | "hard"): {
  roomCode: string;
} {
  // Remove existing room for this host
  for (const [code, room] of roomCodes.entries()) {
    if (room.hostId === hostId) {
      roomCodes.delete(code);
    }
  }
  
  const roomCode = generateRoomCode();
  roomCodes.set(roomCode, {
    hostId,
    joinedIds: new Set([hostId]),
    difficulty,
  });
  
  return { roomCode };
}

export function joinRoom(roomCode: string, userId: string, username: string, elo: number): {
  success: boolean;
  error?: string;
  room?: { hostId: string; playerCount: number; difficulty: "easy" | "medium" | "hard" };
} {
  const room = roomCodes.get(roomCode.toUpperCase());
  if (!room) {
    return { success: false, error: "Room not found" };
  }
  
  if (room.joinedIds.has(userId)) {
    return { success: true, room: { hostId: room.hostId, playerCount: room.joinedIds.size, difficulty: room.difficulty } };
  }
  
  if (room.joinedIds.size >= 2) {
    return { success: false, error: "Room is full" };
  }
  
  room.joinedIds.add(userId);
  
  return { success: true, room: { hostId: room.hostId, playerCount: room.joinedIds.size, difficulty: room.difficulty } };
}

export function getRoom(roomCode: string): {
  hostId: string;
  playerCount: number;
  difficulty: "easy" | "medium" | "hard";
  gameId?: string;
} | null {
  const room = roomCodes.get(roomCode.toUpperCase());
  if (!room) return null;
  return {
    hostId: room.hostId,
    playerCount: room.joinedIds.size,
    difficulty: room.difficulty,
    gameId: room.gameId,
  };
}

export function setRoomGame(roomCode: string, gameId: string) {
  const room = roomCodes.get(roomCode.toUpperCase());
  if (room) room.gameId = gameId;
}

export function deleteRoom(roomCode: string) {
  roomCodes.delete(roomCode.toUpperCase());
}

// ─── Challenge System ───

export function sendChallenge(
  fromUserId: string,
  fromUsername: string,
  toUserId: string,
  toUsername: string,
  difficulty: "easy" | "medium" | "hard"
): Challenge {
  const challenge: Challenge = {
    id: crypto.randomUUID(),
    fromUserId,
    fromUsername,
    toUserId,
    toUsername,
    difficulty,
    status: "pending",
    createdAt: Date.now(),
    expiresAt: Date.now() + 60000, // 1 minute expiry
  };
  
  challenges.set(challenge.id, challenge);
  return challenge;
}

export function getChallenge(challengeId: string): Challenge | undefined {
  return challenges.get(challengeId);
}

export function getIncomingChallenges(userId: string): Challenge[] {
  const now = Date.now();
  // Clean up expired
  for (const [id, c] of challenges.entries()) {
    if (c.status === "pending" && now > c.expiresAt) {
      c.status = "expired";
    }
  }
  return Array.from(challenges.values()).filter(
    c => c.toUserId === userId && c.status === "pending"
  );
}

export function getOutgoingChallenges(userId: string): Challenge[] {
  return Array.from(challenges.values()).filter(
    c => c.fromUserId === userId && c.status === "pending"
  );
}

export function acceptChallenge(challengeId: string, userId: string): {
  success: boolean;
  challenge?: Challenge;
  error?: string;
} {
  const challenge = challenges.get(challengeId);
  if (!challenge) {
    return { success: false, error: "Challenge not found" };
  }
  
  if (challenge.toUserId !== userId) {
    return { success: false, error: "Not the recipient" };
  }
  
  if (challenge.status !== "pending") {
    return { success: false, error: "Challenge no longer pending" };
  }
  
  if (Date.now() > challenge.expiresAt) {
    challenge.status = "expired";
    return { success: false, error: "Challenge expired" };
  }
  
  challenge.status = "accepted";
  return { success: true, challenge };
}

export function declineChallenge(challengeId: string, userId: string): {
  success: boolean;
  error?: string;
} {
  const challenge = challenges.get(challengeId);
  if (!challenge) return { success: false, error: "Challenge not found" };
  if (challenge.toUserId !== userId) return { success: false, error: "Not the recipient" };
  if (challenge.status !== "pending") return { success: false, error: "Not pending" };
  
  challenge.status = "declined";
  return { success: true };
}

export function markChallengeStarted(challengeId: string, gameId: string) {
  const challenge = challenges.get(challengeId);
  if (challenge) {
    challenge.status = "started";
    challenge.gameId = gameId;
  }
}

export function getPlayerGame(userId: string): GameInstance | undefined {
  // Find active game this player is in
  for (const game of games.values()) {
    if ((game.player1Id === userId || game.player2Id === userId) && 
        game.state !== "finished" && game.state !== "timeout") {
      return game;
    }
  }
  return undefined;
}


