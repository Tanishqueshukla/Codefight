import {
  pgTable,
  text,
  timestamp,
  uuid,
  integer,
  boolean,
  jsonb,
  varchar,
  primaryKey,
} from "drizzle-orm/pg-core";

// ── Users ──
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  username: varchar("username", { length: 30 }).unique().notNull(),
  email: varchar("email", { length: 255 }).unique().notNull(),
  passwordHash: text("password_hash").notNull(),
  avatarUrl: text("avatar_url"),
  elo: integer("elo").default(1000).notNull(),
  xp: integer("xp").default(0).notNull(),
  level: integer("level").default(1).notNull(),
  wins: integer("wins").default(0).notNull(),
  losses: integer("losses").default(0).notNull(),
  winStreak: integer("win_streak").default(0).notNull(),
  isOnline: boolean("is_online").default(false).notNull(),
  twitchId: varchar("twitch_id", { length: 50 }),
  twitchUsername: varchar("twitch_username", { length: 50 }),
  twitchAccessToken: text("twitch_access_token"),
  isStreamer: boolean("is_streamer").default(false).notNull(),
  streamTitle: text("stream_title"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ── Code Snippets (Challenges) ──
export const snippets = pgTable("snippets", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title", { length: 100 }).notNull(),
  language: varchar("language", { length: 30 }).notNull(),
  initialCode: text("initial_code").notNull(),
  solutionCode: text("solution_code").notNull(),
  conflictCount: integer("conflict_count").default(2).notNull(),
  difficulty: varchar("difficulty", { length: 10 }).notNull(),
  description: text("description"),
  testCases: jsonb("test_cases"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ── Matches ──
export const matches = pgTable("matches", {
  id: uuid("id").defaultRandom().primaryKey(),
  snippetId: uuid("snippet_id").references(() => snippets.id),
  player1Id: uuid("player1_id")
    .references(() => users.id)
    .notNull(),
  player2Id: uuid("player2_id")
    .references(() => users.id)
    .notNull(),
  winnerId: uuid("winner_id").references(() => users.id),
  state: varchar("state", { length: 20 }).default("waiting").notNull(),
  difficulty: varchar("difficulty", { length: 10 }).default("medium").notNull(),
  powerUpsEnabled: boolean("power_ups_enabled").default(true).notNull(),
  roomCode: varchar("room_code", { length: 6 }).unique(),
  isPrivate: boolean("is_private").default(false).notNull(),
  startedAt: timestamp("started_at"),
  finishedAt: timestamp("finished_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ── Game States (Snapshots) ──
export const gameStates = pgTable("game_states", {
  id: uuid("id").defaultRandom().primaryKey(),
  matchId: uuid("match_id")
    .references(() => matches.id)
    .notNull(),
  playerId: uuid("player_id")
    .references(() => users.id)
    .notNull(),
  currentCode: text("current_code").notNull(),
  resolvedConflicts: integer("resolved_conflicts").default(0).notNull(),
  totalConflicts: integer("total_conflicts").notNull(),
  powerUpsUsed: jsonb("power_ups_used").default([]),
  edits: jsonb("edits").default([]),
  lastSavedAt: timestamp("last_saved_at").defaultNow().notNull(),
});

// ── Power-Up Logs ──
export const powerUpLogs = pgTable("power_up_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  matchId: uuid("match_id")
    .references(() => matches.id)
    .notNull(),
  playerId: uuid("player_id")
    .references(() => users.id)
    .notNull(),
  targetPlayerId: uuid("target_player_id").references(() => users.id),
  powerUpType: varchar("power_up_type", { length: 50 }).notNull(),
  activatedAt: timestamp("activated_at").defaultNow().notNull(),
  effectDuration: integer("effect_duration"),
  roundSecond: integer("round_second"),
});

// ── Friends ──
export const friends = pgTable(
  "friends",
  {
    userId: uuid("user_id")
      .references(() => users.id)
      .notNull(),
    friendId: uuid("friend_id")
      .references(() => users.id)
      .notNull(),
    status: varchar("status", { length: 20 }).default("pending").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.userId, table.friendId] }),
  })
);

// ── Match Queue ──
export const matchQueue = pgTable("match_queue", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id)
    .notNull(),
  elo: integer("elo").notNull(),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
  status: varchar("status", { length: 20 }).default("queued").notNull(),
});

// ── Twitch Chat Votes ──
export const chatVotes = pgTable("chat_votes", {
  id: uuid("id").defaultRandom().primaryKey(),
  matchId: uuid("match_id")
    .references(() => matches.id)
    .notNull(),
  viewerName: varchar("viewer_name", { length: 50 }).notNull(),
  powerUpType: varchar("power_up_type", { length: 50 }).notNull(),
  targetPlayerId: uuid("target_player_id")
    .references(() => users.id)
    .notNull(),
  votedAt: timestamp("voted_at").defaultNow().notNull(),
});

// ── Match Replays (code snapshots) ──
export const matchReplays = pgTable("match_replays", {
  id: uuid("id").defaultRandom().primaryKey(),
  matchId: uuid("match_id")
    .references(() => matches.id)
    .notNull(),
  playerId: uuid("player_id")
    .references(() => users.id)
    .notNull(),
  timestamp: integer("timestamp").notNull(), // ms since game start
  code: text("code").notNull(),
  cursorLine: integer("cursor_line"),
  cursorColumn: integer("cursor_column"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
