import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    name: v.string(),
    avatar: v.optional(v.string()),
    trophies: v.number(),
    coins: v.number(),
    diamonds: v.number(),
    streak: v.number(),
    level: v.string(),
    xp: v.number(),
    mistakeMemory: v.array(v.string()),
    topics: v.array(v.string()),
    lastLogin: v.number(),
    isGuest: v.boolean(),
  }),

  cards: defineTable({
    name: v.string(),
    src: v.string(),
    mana: v.number(),
    type: v.string(), // Grammar, Vocabulary, General
    description: v.string(),
    level: v.string(), // A1, A2, etc.
    rarity: v.optional(v.string()),
  }),

  playerDecks: defineTable({
    userId: v.id("users"),
    slot1: v.optional(v.id("cards")),
    slot2: v.optional(v.id("cards")),
    slot3: v.optional(v.id("cards")),
    slot4: v.optional(v.id("cards")),
  }).index("by_user", ["userId"]),

  games: defineTable({
    player1Id: v.id("users"),
    player2Id: v.optional(v.id("users")), // null = AI opponent
    status: v.string(), // waiting, playing, finished
    player1Health: v.number(),
    player2Health: v.number(),
    player1Mana: v.number(),
    player2Mana: v.number(),
    currentTurn: v.string(), // player1, player2
    winner: v.optional(v.string()),
    player1TrophyChange: v.optional(v.number()),
    player2TrophyChange: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_status", ["status"]),

  gameQuestions: defineTable({
    gameId: v.id("games"),
    playerId: v.id("users"),
    cardType: v.string(),
    taskType: v.string(),
    instruction: v.string(),
    options: v.optional(v.array(v.string())),
    correctAnswer: v.string(),
    playerAnswer: v.optional(v.string()),
    isCorrect: v.optional(v.boolean()),
    createdAt: v.number(),
  }).index("by_game", ["gameId"]),

  leaderboard: defineTable({
    userId: v.id("users"),
    name: v.string(),
    trophies: v.number(),
    streak: v.number(),
    region: v.string(), // school, regional, international
    updatedAt: v.number(),
  }).index("by_region_trophies", ["region", "trophies"])
    .index("by_region_streak", ["region", "streak"]),

  dailyQuests: defineTable({
    userId: v.id("users"),
    date: v.string(), // YYYY-MM-DD
    tasksCompleted: v.number(),
    coinsEarned: v.number(),
    mistakesReviewed: v.array(v.string()),
  }).index("by_user_date", ["userId", "date"]),

  chatMessages: defineTable({
    roomId: v.string(), // "clan" or friend chat id
    senderId: v.id("users"),
    senderName: v.string(),
    text: v.string(),
    isAi: v.boolean(),
    createdAt: v.number(),
  }).index("by_room", ["roomId", "createdAt"]),
});
