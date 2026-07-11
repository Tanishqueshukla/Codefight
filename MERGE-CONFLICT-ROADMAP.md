# 🚀 MergeConflict: The Game — Git Wars

**2 developers, 1 file, 0 chill.**  
A real-time multiplayer battle game where two devs edit the same code file simultaneously. The first to correctly merge their changes wins.

---

## 📋 Table of Contents

1. [Vision & Concept](#-vision--concept)
2. [Architecture Overview](#-architecture-overview)
3. [Phase 0: Foundation (Week 1)](#️-phase-0-foundation-week-1)
4. [Phase 1: Real-Time Arena (Week 2-3)](#-phase-1-real-time-arena-week-2-3)
5. [Phase 2: Power-Ups & Game Logic (Week 4-5)](#-phase-2-power-ups--game-logic-week-4-5)
6. [Phase 3: Matchmaking & Lobby (Week 6)](#-phase-3-matchmaking--lobby-week-6)
7. [Phase 4: Streamer Mode & Spectator (Week 7)](#-phase-4-streamer-mode--spectator-week-7)
8. [Phase 5: Polish & Production (Week 8+)](#-phase-5-polish--production-week-8)
9. [Database Schema (Full)](#-database-schema-full)
10. [API Reference](#-api-reference)
11. [Power-Ups Design](#-power-ups-design)
12. [WebSocket Events Reference](#-websocket-events-reference)
13. [UI/UX Mockups (Text)](#-uiux-mockups-text)
14. [Deployment](#-deployment)

---

## 🎯 Vision & Concept

### The Hook
Two players log in. They see a shared code editor. Both write code simultaneously. Random "merge conflicts" appear — the code gets corrupted with conflicting changes. Players must fix the code correctly before the opponent. First to pass all tests wins.

### Target Audience
- Developers (primary) — understands git, code, merge conflicts
- Twitch viewers — watch the chaos, vote on power-ups
- Tech communities — hackathons, coding challenges

### Core Loop
1. **Match** — Find opponent via matchmaking or invite
2. **Read** — Both see the same starting code snippet
3. **Race** — Code gets corrupted with merge conflicts (simulated)
4. **Fix** — Players resolve conflicts by editing the code
5. **Win** — First to submit correct, syntactically valid code wins
6. **Spectate** — Twitch viewers watch live, can trigger power-ups via chat

### Power-Ups (Twitch-Integrated)
| Power-Up | Effect | Cost |
|----------|--------|------|
| **Auto-Resolve** | Automatically fixes one random conflict for you | 50 points |
| **Blame Teammate** | Opponent's editor lags for 5 seconds | 75 points |
| **Nuke Their Changes** | Deletes opponent's last 3 edits | 100 points |
| **Force Push** | Temporarily freeze opponent's ability to save | 60 points |
| **Rebase** | Shuffle remaining conflicts to easier versions for you | 80 points |
| **Stash** | Hide 2 lines of your current code (opponent can't see it) | 40 points |

---

## 🏗 Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                    Browser (Client)                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────┐  │
│  │  Lobby   │  │  Arena   │  │  Spectator Mode  │  │
│  │  UI      │  │  Editor  │  │  (Twitch Embed)  │  │
│  └──────────┘  └──────────┘  └──────────────────┘  │
│         │            │                  │           │
│         ▼            ▼                  ▼           │
│  ┌──────────────────────────────────────────────┐   │
│  │         WebSocket Client (socket.io)         │   │
│  └──────────────────────────────────────────────┘   │
└──────────────────────┬──────────────────────────────┘
                       │
        ┌──────────────┼──────────────┐
        ▼              ▼              ▼
┌────────────┐ ┌────────────┐ ┌──────────────────┐
│  Next.js   │ │  WebSocket │ │  Twitch PubSub   │
│  API Routes│ │  Server    │ │  / EventSub API  │
│  (REST)    │ │  (socket)  │ │                  │
└──────┬─────┘ └──────┬─────┘ └────────┬─────────┘
       │              │                │
       ▼              ▼                ▼
┌──────────────────────────────────────────────┐
│            PostgreSQL (via Drizzle ORM)       │
│  ┌──────────┐ ┌──────────┐ ┌──────────────┐  │
│  │ Users    │ │ Matches  │ │ Game States  │  │
│  │          │ │          │ │ (Snapshots)  │  │
│  └──────────┘ └──────────┘ └──────────────┘  │
│  ┌──────────┐ ┌──────────┐ ┌──────────────┐  │
│  │ Leaderbd │ │ PowerUp  │ │ Code Snippet │  │
│  │          │ │ Logs     │ │ Library      │  │
│  └──────────┘ └──────────┘ └──────────────┘  │
└──────────────────────────────────────────────┘
```

### Tech Stack
| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 16 (App Router), React 19, Tailwind CSS 4 |
| **Real-Time** | WebSocket (socket.io) — custom server alongside Next.js |
| **Backend** | Next.js API Routes + Socket.io server |
| **Database** | PostgreSQL via Drizzle ORM |
| **Auth** | NextAuth.js (or any JWT-based auth) |
| **Twitch** | Twitch API + PubSub/EventSub for chat integration |
| **Editor** | Monaco Editor (VS Code's editor) or CodeMirror |
| **Deployment** | Docker / Vercel (serverless API) + separate WS server |

---

## 🛠️ Phase 0: Foundation (Week 1)

### Goal: Project scaffold, DB, basic auth, landing page

#### Deliverables

##### ✅ 0.1 — Project Setup
- [ ] Next.js 16 App Router with Tailwind CSS 4
- [ ] Drizzle ORM + PostgreSQL connected
- [ ] TypeScript strict mode enabled
- [ ] WebSocket server scaffold (socket.io) at `/ws` or separate port

##### ✅ 0.2 — Database Schema (Initial)
- [ ] `users` table
- [ ] `snippets` table (code challenge library)
- [ ] `matches` table
- [ ] `game_states` table (snapshots of ongoing games)

##### ✅ 0.3 — Authentication System
- [ ] Login/Register with email + password (hashed)
- [ ] JWT-based session tokens
- [ ] Protected API routes middleware
- [ ] Username + avatar selection

##### ✅ 0.4 — Landing Page
- [ ] Hero section explaining the game
- [ ] "Play Now" CTA → redirects to Lobby
- [ ] Leaderboard preview (top 10)
- [ ] Responsive design

##### ✅ 0.5 — Lobby UI (Basic)
- [ ] Player avatar + username display
- [ ] "Find Match" button → queue system
- [ ] "Create Private Room" → shareable invite link
- [ ] List of online players

---

## 🎮 Phase 1: Real-Time Arena (Week 2-3)

### Goal: Two players in a shared code editor, core game loop

#### Deliverables

##### ✅ 1.1 — WebSocket Infrastructure
- [ ] Socket.io server running alongside Next.js
- [ ] Room-based channels (`room:matchId`)
- [ ] Event handlers for `join`, `leave`, `code-update`, `submit`
- [ ] Reconnection handling (player drops → 30s reconnect window)

##### ✅ 1.2 — Shared Code Editor (Monaco)
- [ ] Integrated Monaco Editor in the game page
- [ ] Real-time cursor sync (see opponent's cursor position)
- [ ] Language selection per snippet (JavaScript, Python, etc.)
- [ ] Read-only mode before game starts

##### ✅ 1.3 — Game State Machine
| State | Description |
|-------|-------------|
| `waiting` | Both players connected, countdown starts |
| `playing` | Active editing, conflicts being injected |
| `conflict` | A merge conflict is injected into the code |
| `submitted` | One player submitted their solution |
| `judging` | Server validates the submitted code |
| `finished` | Winner declared, stats recorded |
| `timeout` | No winner within time limit → draw/points split |

##### ✅ 1.4 — Merge Conflict Generation Engine
- [ ] Take a clean code snippet
- [ ] Apply 2-3 conflicting edits to create a "broken" version
- [ ] Inject `<<<<<<<`, `=======`, `>>>>>>>` markers
- [ ] Multiple difficulty levels:
  - **Easy**: 1 conflict, obvious fix
  - **Medium**: 2-3 conflicts, some overlapping
  - **Hard**: 3-4 conflicts, nested, syntax-breaking

##### ✅ 1.5 — Validation & Judging
- [ ] Server-side code validation (syntax check via `esprima` / Python AST)
- [ ] Compare submitted code against expected solution
- [ ] Handle edge cases: both submit simultaneously

##### ✅ 1.6 — Round Timer
- [ ] 3-2-1 countdown before game starts
- [ ] 120-second game timer displayed prominently
- [ ] Overtime mechanic (both get +30s if no winner)

---

## ⚡ Phase 2: Power-Ups & Game Logic (Week 4-5)

### Goal: Full game mechanics, scoring, power-ups, progression

#### Deliverables

##### ✅ 2.1 — Power-Up System
- [ ] Server-side power-up state machine
- [ ] Power-up cooldowns (15s between uses)
- [ ] Visual effects when power-up is activated
- [ ] Sound effects (optional)

**Implementation details per power-up:**
| Power-Up | Server Logic |
|----------|-------------|
| Auto-Resolve | Server picks 1 conflict, replaces markers with correct code, pushes update |
| Blame Teammate | Server sends `lag: 5000ms` event to opponent, client delays all input |
| Nuke Their Changes | Server stores last 3 ops from opponent, reverts them, pushes snapshot |
| Force Push | Freezes opponent's editor (read-only) for 8s |
| Rebase | Server regenerates conflicts with simpler variants for this player |
| Stash | 2 random lines hidden from opponent's view (blurred in editor) |

##### ✅ 2.2 — Power-Up UI
- [ ] Power-up cards at bottom of screen
- [ ] Cooldown indicator (circular progress)
- [ ] Activation animation (flash + sound)
- [ ] Notification toast when opponent uses a power-up

##### ✅ 2.3 — Scoring System
- [ ] Base win: +100 points
- [ ] Time bonus: remaining seconds × 2
- [ ] Difficulty multiplier: Easy=1x, Medium=1.5x, Hard=2x
- [ ] Win streak bonus: +10 per consecutive win
- [ ] Power-up efficiency bonus: unused power-ups at win = +20 each

##### ✅ 2.4 — Leaderboard System
- [ ] ELO-like ranking system
- [ ] Global leaderboard (top 100)
- [ ] Weekly leaderboard (resets Monday)
- [ ] Friend leaderboard

##### ✅ 2.5 — Player Progression
- [ ] XP system: earn XP per match
- [ ] Levels 1-50 with titles:
  - Level 1: `git init`
  - Level 10: `git commit`
  - Level 25: `git merge`
  - Level 50: `git master`
- [ ] Unlockable avatars at milestone levels

---

## 🔗 Phase 3: Matchmaking & Lobby (Week 6)

### Goal: Production-ready matchmaking, friend invites, private rooms

#### Deliverables

##### ✅ 3.1 — Matchmaking Queue
- [ ] Skill-based matchmaking (ELO proximity)
- [ ] Queue timer with estimated wait
- [ ] Cancel queue button
- [ ] Fallback to any opponent after 60s

##### ✅ 3.2 — Private Rooms
- [ ] Room code generation (6-char alphanumeric)
- [ ] Share link: `mergeconflict.io/join/ABC123`
- [ ] Room settings: difficulty, time limit, power-ups enabled/disabled

##### ✅ 3.3 — Friend System
- [ ] Add/remove friends
- [ ] Online status indicator
- [ ] Challenge friend to game
- [ ] Friend leaderboard tab

##### ✅ 3.4 — Player Profiles
- [ ] Public profile page: `/player/[username]`
- [ ] Stats: wins, losses, win rate, avg resolve time
- [ ] Match history (last 20 matches)
- [ ] Achievement badges display

---

## 📺 Phase 4: Streamer Mode & Spectator (Week 7)

### Goal: Twitch integration, spectating, chat-powered chaos

#### Deliverables

##### ✅ 4.1 — Twitch Authentication
- [ ] "Sign in with Twitch" OAuth
- [ ] Streamer scope: `chat:read`, `channel:moderate`
- [ ] Store Twitch access tokens (encrypted)

##### ✅ 4.2 — Spectator Mode
- [ ] `/watch/[matchId]` — real-time spectate
- [ ] Split view: both player's editors + cursors
- [ ] Chat overlay
- [ ] Power-up status for both players

##### ✅ 4.3 — Twitch Chat Integration
- [ ] Bot joins streamer's chat
- [ ] Chat commands for viewers:
  - `!autoresolve @player1` — vote to auto-resolve for player 1
  - `!blame @player2` — vote to blame player 2
  - `!nuke @player1` — vote to nuke player 1's changes
- [ ] Vote tallying: most votes within 10s triggers power-up
- [ ] Rate limiting: 1 vote per viewer per 30s

##### ✅ 4.4 — Stream Overlay
- [ ] OBS Browser Source compatible page
- [ ] Clean, minimal UI with:
  - Both player names + scores
  - Live editor (read-only view)
  - Power-up activity feed
  - Timer
- [ ] Transparent background option

##### ✅ 4.5 — Clip Generator
- [ ] After game ends, generate a highlight clip:
  - Final code submission
  - Winning moment
  - Power-up usage highlights
- [ ] Downloadable as GIF/MP4
- [ ] Share to Twitter/Discord

---

## 🚀 Phase 5: Polish & Production (Week 8+)

### Goal: Production-ready, scalable, and fun

#### Deliverables

##### ✅ 5.1 — Sound Design
- [ ] Ticking clock sound (last 10 seconds)
- [ ] Power-up activation sounds
- [ ] Match start/end jingles
- [ ] Merge conflict injection sound (alarm bell)

##### ✅ 5.2 — Animations & Effects
- [ ] Screen shake on power-up activation
- [ ] Particle effects on merge resolve
- [ ] Victory/defeat screen animations
- [ ] Confetti on win streak

##### ✅ 5.3 — Accessibility
- [ ] Keyboard shortcuts for power-ups (1-6 keys)
- [ ] Screen reader friendly
- [ ] High contrast mode
- [ ] Color-blind friendly conflict markers

##### ✅ 5.4 — Anti-Cheat
- [ ] Client-side input validation (first line of defense)
- [ ] Server-side code execution validation
- [ ] Rate limiting on edits (max 20 edits/second)
- [ ] Suspicious activity logging + review

##### ✅ 5.5 — Performance
- [ ] WebSocket message batching
- [ ] Debounced code sync (300ms)
- [ ] Database connection pooling (already configured)
- [ ] CDN for static assets

##### ✅ 5.6 — Testing
- [ ] Unit tests for game engine
- [ ] Integration tests for WebSocket events
- [ ] E2E tests with Cypress/Playwright
- [ ] Load testing (100 concurrent games)

##### ✅ 5.7 — Deployment
- [ ] Docker Compose setup (app + postgres + redis)
- [ ] WebSocket server on separate subdomain (ws.mergeconflict.io)
- [ ] CI/CD pipeline (GitHub Actions)
- [ ] Monitoring: Sentry (errors), Grafana (metrics)

---

## 🗄 Full Database Schema (Drizzle ORM)

Below is the complete schema you'll build incrementally across all phases:

```typescript
// src/db/schema.ts

import { pgTable, text, timestamp, uuid, integer, boolean, jsonb, varchar, primaryKey, foreignKey } from "drizzle-orm/pg-core";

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
  twitchAccessToken: text("twitch_access_token"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ── Code Snippets (Challenges) ──
export const snippets = pgTable("snippets", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title", { length: 100 }).notNull(),
  language: varchar("language", { length: 30 }).notNull(), // javascript, python, etc.
  initialCode: text("initial_code").notNull(),           // clean starting code
  solutionCode: text("solution_code").notNull(),         // expected correct output
  conflictCount: integer("conflict_count").default(2).notNull(),
  difficulty: varchar("difficulty", { length: 10 }).notNull(), // easy, medium, hard
  description: text("description"),                      // instructions shown to players
  testCases: jsonb("test_cases"),                        // JSON array of test inputs/outputs
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ── Matches ──
export const matches = pgTable("matches", {
  id: uuid("id").defaultRandom().primaryKey(),
  snippetId: uuid("snippet_id").references(() => snippets.id),
  player1Id: uuid("player1_id").references(() => users.id).notNull(),
  player2Id: uuid("player2_id").references(() => users.id).notNull(),
  winnerId: uuid("winner_id").references(() => users.id),
  state: varchar("state", { length: 20 }).default("waiting").notNull(), // waiting, playing, conflict, submitted, judging, finished, timeout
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
  matchId: uuid("match_id").references(() => matches.id).notNull(),
  playerId: uuid("player_id").references(() => users.id).notNull(),
  currentCode: text("current_code").notNull(),            // player's current editor content
  resolvedConflicts: integer("resolved_conflicts").default(0).notNull(),
  totalConflicts: integer("total_conflicts").notNull(),
  powerUpsUsed: jsonb("power_ups_used").default([]),      // [{type, timestamp}]
  edits: jsonb("edits").default([]),                      // [{timestamp, delta}]
  lastSavedAt: timestamp("last_saved_at").defaultNow().notNull(),
});

// ── Power-Up Logs ──
export const powerUpLogs = pgTable("power_up_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  matchId: uuid("match_id").references(() => matches.id).notNull(),
  playerId: uuid("player_id").references(() => users.id).notNull(),
  targetPlayerId: uuid("target_player_id").references(() => users.id),
  powerUpType: varchar("power_up_type", { length: 50 }).notNull(),
  activatedAt: timestamp("activated_at").defaultNow().notNull(),
  effectDuration: integer("effect_duration"),              // in milliseconds
  roundSecond: integer("round_second"),                    // at which second of the game
});

// ── Friends ──
export const friends = pgTable("friends", {
  userId: uuid("user_id").references(() => users.id).notNull(),
  friendId: uuid("friend_id").references(() => users.id).notNull(),
  status: varchar("status", { length: 20 }).default("pending").notNull(), // pending, accepted, blocked
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  pk: primaryKey({ columns: [table.userId, table.friendId] }),
}));

// ── Match Queue ──
export const matchQueue = pgTable("match_queue", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id).notNull(),
  elo: integer("elo").notNull(),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
  status: varchar("status", { length: 20 }).default("queued").notNull(), // queued, matched, cancelled
});
```

---

## 📡 API Reference

### REST Endpoints (Next.js API Routes)

| Method | Endpoint | Description | Phase |
|--------|----------|-------------|-------|
| POST | `/api/auth/register` | Register new user | 0 |
| POST | `/api/auth/login` | Login, returns JWT | 0 |
| GET | `/api/auth/me` | Current user profile | 0 |
| GET | `/api/snippets` | List code challenges | 0 |
| GET | `/api/snippets/:id` | Get challenge details | 0 |
| POST | `/api/snippets` | Admin: create challenge | 0 |
| GET | `/api/leaderboard` | Global leaderboard | 2 |
| GET | `/api/leaderboard/weekly` | Weekly leaderboard | 2 |
| GET | `/api/friends` | List friends | 3 |
| POST | `/api/friends/request` | Send friend request | 3 |
| POST | `/api/friends/accept` | Accept friend request | 3 |
| GET | `/api/player/:username` | Public player profile | 3 |
| GET | `/api/player/:username/matches` | Match history | 3 |
| POST | `/api/rooms` | Create private room | 3 |
| GET | `/api/rooms/:code` | Get room details | 3 |
| GET | `/api/achievements` | List achievements | 2 |
| POST | `/api/twitch/link` | Link Twitch account | 4 |
| GET | `/api/twitch/overlay` | Stream overlay data | 4 |

---

## 🔌 WebSocket Events Reference

### Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `join:queue` | `{ elo }` | Enter matchmaking queue |
| `leave:queue` | `{}` | Leave matchmaking queue |
| `join:room` | `{ roomCode }` | Join private room |
| `join:match` | `{ matchId }` | Join active match |
| `leave:match` | `{ matchId }` | Leave/disconnect |
| `code:update` | `{ matchId, code, cursor }` | Send code edit |
| `conflict:resolve` | `{ matchId, conflictIndex }` | Mark conflict as resolved |
| `powerup:use` | `{ matchId, type, targetId }` | Activate power-up |
| `game:submit` | `{ matchId, code }` | Submit final solution |
| `spectate:join` | `{ matchId }` | Join as spectator |
| `spectate:leave` | `{ matchId }` | Leave spectator mode |
| `twitch:vote` | `{ matchId, powerUpType, targetPlayer }` | Twitch chat vote |

### Server → Client

| Event | Payload | Description |
|-------|---------|-------------|
| `match:found` | `{ matchId, opponent, snippet }` | Match found! |
| `match:countdown` | `{ seconds: 3 }` → `3, 2, 1` | Round start countdown |
| `match:start` | `{ matchId, snippet, timerDuration }` | Game started |
| `match:timer` | `{ remainingSeconds }` | Timer sync (every 1s) |
| `match:conflict` | `{ conflicts: [{line, type}] }` | Conflicts injected |
| `code:sync` | `{ playerId, code, cursor }` | Opponent's code update |
| `powerup:activated` | `{ playerId, type, effect }` | Power-up activated |
| `powerup:targeted` | `{ type, effect }` | You've been targeted! |
| `powerup:cooldown` | `{ availableAt }` | Power-up cooldown info |
| `game:submitted` | `{ playerId }` | Opponent submitted |
| `game:judging` | `{}` | Server is validating |
| `game:result` | `{ winner, scores, replay }` | Game over |
| `error` | `{ message, code }` | Error notification |
| `player:disconnected` | `{ playerId, reconnectWindow }` | Player DC'd |
| `player:reconnected` | `{ playerId }` | Player back |
| `spectator:joined` | `{ spectatorCount }` | Spectator count update |
| `twitch:vote:tally` | `{ powerUp, votes, remaining }` | Vote status update |

---

## 🎨 UI/UX Mockups (Text)

### Landing Page (`/`)
```
┌──────────────────────────────────────────────────────────┐
│  [Logo] MergeConflict: Git Wars    [Login] [Register]    │
├──────────────────────────────────────────────────────────┤
│                                                          │
│   ╔═══════════════════════════════════════════════════╗  │
│   ║  ⚔️ Two Devs Enter. One File Leaves.             ║  │
│   ║                                                   ║  │
│   ║  Real-time coding battles where merge conflicts   ║  │
│   ║  are your weapons. Write code. Fight chaos.       ║  │
│   ║                                                   ║  │
│   ║  [🎮 Play Now — Free]                             ║  │
│   ╚═══════════════════════════════════════════════════╝  │
│                                                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐              │
│  │ 1v1 Battle│  │Power-Ups│  │Leaderbd │              │
│  │ Fight any │  │6 unique │  │Top 100  │              │
│  │ developer │  │abilities│  │players  │              │
│  └──────────┘  └──────────┘  └──────────┘              │
│                                                          │
│  ┌─ Leaderboard Preview ──────────────────────────────┐  │
│  │ #1  gitMaster   1500 ELO  ███████████▌  92% WR     │  │
│  │ #2  mergeQueen  1420 ELO  ██████████▌   88% WR     │  │
│  │ #3  rebaseGod   1380 ELO  █████████    85% WR      │  │
│  │ #4  pushForce   1350 ELO  ████████▌    81% WR      │  │
│  │ #5  stashKing   1310 ELO  ████████     79% WR      │  │
│  └────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────┘
```

### Lobby (`/lobby`)
```
┌──────────────────────────────────────────────────────────┐
│  [Logo]  [👤 PlayerName]  [🏆 1200 ELO]  [⚙️]           │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  ┌───────────── Main Panel ─────────────────────────────┐│
│  │                                                      ││
│  │  [🔍 Find Match]       [🔗 Create Private Room]     ││
│  │                                                      ││
│  │  ┌─ Queue Status ───────────────────────────────────┐││
│  │  │  Searching for opponent... ELo: 1100-1300       │││
│  │  │  ⏱️ Estimated wait: 15s                          │││
│  │  │  ████████████░░░░░░░  60%                       │││
│  │  │  [Cancel]                                       │││
│  │  └─────────────────────────────────────────────────┘││
│  │                                                      ││
│  │  ┌─ Difficulty ────────────────────────────────────┐││
│  │  │  ○ Easy  ○ Medium  ◎ Hard                      │││
│  │  └─────────────────────────────────────────────────┘││
│  │                                                      ││
│  │  ┌─ Online Friends ────────────────────────────────┐││
│  │  │  🟢 dev_girl — [Challenge]                      │││
│  │  │  🟢 codemaster — [Challenge]                    │││
│  │  │  ⚪ offlineman — (offline)                      │││
│  │  └─────────────────────────────────────────────────┘││
│  └──────────────────────────────────────────────────────┘│
└──────────────────────────────────────────────────────────┘
```

### Arena / Game View (`/game/:matchId`)
```
┌──────────────────────────────────────────────────────────┐
│  🟢 Player1 (You)     ⏱️ 1:45     🔴 Player2            │
│  🔥 3 Win Streak      ─── VS ──   2 Win Streak          │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  ┌─ Code Editor ───────────────────────────────────────┐ │
│  │  // 🚩 MERGE CONFLICT: Merge the two functions      │ │
│  │                                                      │ │
│  │  function calculateScore(points, bonus) {           │ │
│  │  <<<<<<< HEAD                                        │ │
│  │    return points * 2 + bonus;                       │ │
│  │  =======                                             │ │
│  │    return (points + bonus) * 1.5;                   │ │
│  │  >>>>>>> opponent                                    │ │
│  │  }                                                   │ │
│  │                                                      │ │
│  │  [📝 You are editing...]  [👤 Opponent cursor here] │ │
│  └──────────────────────────────────────────────────────┘ │
│                                                          │
│  ┌─ Power-Ups ─────────────────────────────────────────┐ │
│  │  [1]🔄 Auto-Resolve  [2]🗣️ Blame  [3]💥 Nuke       │ │
│  │  [4]🚀 Force Push     [5]🔄 Rebase  [6]📦 Stash     │ │
│  │                                                      │ │
│  │  💡 Tip: Use power-ups wisely! 15s cooldown          │ │
│  └──────────────────────────────────────────────────────┘ │
│                                                          │
│  [Submit Solution]  Conflicts Resolved: 1/3             │
└──────────────────────────────────────────────────────────┘
```

### Stream Overlay (`/overlay/:matchId`)
```
┌──────────────────────────────────────────────────────────┐
│                                                          │
│  ┌──── Player 1 ────┐    ⏱️ 0:58    ┌──── Player 2 ────┐│
│  │  👤 CodeMaster    │               │  👤 DevSlayer    ││
│  │  ⭐ 1450 ELO      │               │  ⭐ 1380 ELO     ││
│  │  🔥 3 Streak      │               │  🔥 1 Streak     ││
│  └───────────────────┘               └───────────────────┘│
│                                                          │
│  ┌─ Shared Code (Read-Only) ───────────────────────────┐ │
│  │  function calculateScore(points, bonus) {           │ │
│  │    <<<<<<< HEAD                                      │ │
│  │    return points * 2 + bonus;                       │ │
│  │    =======                                           │ │
│  │    return (points + bonus) * 1.5;                   │ │
│  │    >>>>>>> opponent                                  │ │
│  │  }                                                   │ │
│  │                                                      │ │
│  │  🟢 Player 1 editing line 3   🔴 Player 2 editing… │ │
│  └──────────────────────────────────────────────────────┘ │
│                                                          │
│  ⚡ POWER-UP: Auto-Resolve on Player1!                    │
│  💬 Chat: !autoresolve @Player1 (12 votes)               │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

---

## 📦 Package Dependencies (to install incrementally)

```
# Phase 0 - Foundation
socket.io, socket.io-client       # WebSocket real-time
bcryptjs, jsonwebtoken            # Auth
@monaco-editor/react              # Code editor (or @codemirror/view + packages)

# Phase 2 - Power-Ups
framer-motion                     # Animations
react-hot-toast                   # Notifications

# Phase 3 - Friends
@tanstack/react-query             # Server state management

# Phase 4 - Twitch
twitch-auth, @twurple/api        # Twitch API integration

# Phase 5 - Polish
react-confetti                    # Victory effects
use-sound                         # Sound effects
howler                            # Audio playback
```

---

## 🧪 Testing Strategy

### Unit Tests (Vitest)
- `game-engine.test.ts` — conflict generation, validation logic
- `scoring.test.ts` — scoring calculations
- `power-ups.test.ts` — power-up effects

### Integration Tests
- WebSocket event handlers
- API endpoints (REST)
- Database queries

### E2E Tests (Playwright)
- Full game flow: login → find match → play → win
- Power-up activation and effect
- Reconnection handling
- Spectator mode

---

## 🐳 Docker Compose (Production)

```yaml
version: "3.8"
services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://postgres:postgres@db:5432/app_db
    depends_on:
      - db

  ws-server:
    build: .
    command: node server.js
    ports:
      - "3001:3001"
    environment:
      - DATABASE_URL=postgresql://postgres:postgres@db:5432/app_db
    depends_on:
      - db

  db:
    image: postgres:16
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: app_db
    volumes:
      - pgdata:/var/lib/postgresql/data
    ports:
      - "5432:5432"

volumes:
  pgdata:
```

---

## 📈 Success Metrics

| Metric | Target |
|--------|--------|
| Average match time | < 3 min |
| Player retention (D1) | > 40% |
| Power-ups used per game | > 2 |
| Twitch chat participation | > 15% of viewers |
| Match quality (elo diff) | < 200 |
| Server uptime | > 99.5% |

---

## 🗺 Summary: Build Order

```
Week 1  ─────────── Phase 0: Foundation
         ├── Scaffold, DB, Auth, Landing Page, Lobby

Week 2-3 ────────── Phase 1: Real-Time Arena
         ├── WebSocket, Monaco Editor, Game State Machine
         ├── Conflict Engine, Validation, Timer

Week 4-5 ────────── Phase 2: Power-Ups & Game Logic
         ├── 6 Power-Ups, Scoring, Leaderboard, Progression

Week 6  ─────────── Phase 3: Matchmaking & Lobby
         ├── Matchmaking Queue, Private Rooms, Friends, Profiles

Week 7  ─────────── Phase 4: Streamer Mode
         ├── Twitch Auth, Spectator Mode, Chat Integration, Overlay

Week 8+ ─────────── Phase 5: Polish & Production
         ├── Sound, Animations, Anti-Cheat, Testing, Deployment
```

---

> **"Merge conflicts don't have to be painful — make them a game."**  
> Ready to build? Start with Phase 0 and let's git this party started! 🚀
