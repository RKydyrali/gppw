# FIGHTON

An English learning card battle game built with React, Vite, Tailwind CSS, and Convex.

## Features

- **Real-time 1v1 PvP Battles** — Find opponents and battle in real-time
- **AI Opponent** — Play against AI when no human opponent is available
- **Card Battle System** — Drag-and-play cards with mana costs, answer AI-generated English questions to deal damage
- **Daily Quests** — AI-generated vocabulary, grammar, and mistake review tasks
- **Deck Builder** — Customize your 4-card battle deck
- **Leaderboard** — School, Regional, and International rankings
- **Community Chat** — Clan chat and friend DMs with AI moderation
- **Guest Play** — No registration required, instant play

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19 + Vite + TypeScript + Tailwind CSS v4 |
| Backend | Convex (real-time database + server functions) |
| AI | OpenRouter API with fallback models |
| Icons | Lucide React |

## AI Models (OpenRouter)

- **Primary**: `openai/gpt-4o-mini`
- **Fallback 1**: `stepfun/stepfun-3.5-flash`
- **Fallback 2**: `openai/gpt-oss-120b`

## Game Mechanics

- **Mana**: Regenerates 1 per second (max 10)
- **Health**: 3 hearts per player
- **Cards**: Grammar, Vocabulary types with mana costs 1-5
- **Questions**: AI-generated based on player level (A1, A2...) and mistake history
- **Win**: +30 trophies, +100 coins | **Loss**: -25 trophies, +50 coins

## Running Locally

```bash
# Install dependencies
npm install

# Start Convex dev server (in one terminal)
npx convex dev

# Start Vite dev server (in another terminal)
npm run dev
```

## Environment Variables

Set in Convex dashboard:
- `OPENROUTER_API_KEY` — Your OpenRouter API key

## Project Structure

```
fighton/
├── convex/           # Convex backend functions
│   ├── schema.ts     # Database schema
│   ├── cards.ts      # Card data
│   ├── games.ts      # Game logic
│   ├── users.ts      # Guest auth & user stats
│   ├── openrouter.ts # AI question generation
│   ├── leaderboard.ts
│   └── chat.ts
├── src/
│   ├── pages/        # All 6 game pages
│   ├── components/   # Layout, shared UI
│   ├── hooks/        # Guest auth hook
│   └── types/        # TypeScript types
└── dist/             # Production build
```

## Pages

1. **Home** — Profile, arena progression, battle button
2. **Battle** — Matchmaking, PvP/AI card battles
3. **Daily Quests** — AI-generated practice tasks
4. **Decks** — Card collection & deck builder
5. **Leaderboard** — Rankings by trophies/streak
6. **Community** — Chat with AI moderation
