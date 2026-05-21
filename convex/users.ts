import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const createGuest = mutation({
  args: { name: v.optional(v.string()) },
  returns: v.id("users"),
  handler: async (ctx, args) => {
    const name = args.name || `Guest_${Math.floor(Math.random() * 100000)}`;
    const userId = await ctx.db.insert("users", {
      name,
      trophies: 0,
      coins: 500,
      diamonds: 10,
      streak: 0,
      level: "A1",
      xp: 0,
      mistakeMemory: ["Present Simple Tense conjugation", "Use of 'a' and 'an' articles", "'am', 'is', 'are'"],
      topics: ["Daily routine", "Family and friends", "Describing hobbies", "Ordering food"],
      lastLogin: Date.now(),
      isGuest: true,
    });
    return userId;
  },
});

export const getCurrentUser = query({
  args: { userId: v.id("users") },
  returns: v.any(),
  handler: async (ctx, args) => {
    return await ctx.db.get(args.userId);
  },
});

export const updateUserStats = mutation({
  args: {
    userId: v.id("users"),
    trophies: v.optional(v.number()),
    coins: v.optional(v.number()),
    diamonds: v.optional(v.number()),
    xp: v.optional(v.number()),
    mistakeMemory: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const update: Record<string, any> = {};
    if (args.trophies !== undefined) update.trophies = args.trophies;
    if (args.coins !== undefined) update.coins = args.coins;
    if (args.diamonds !== undefined) update.diamonds = args.diamonds;
    if (args.xp !== undefined) update.xp = args.xp;
    if (args.mistakeMemory !== undefined) update.mistakeMemory = args.mistakeMemory;
    await ctx.db.patch(args.userId, update);
  },
});

export const getOrCreateDeck = query({
  args: { userId: v.id("users") },
  returns: v.any(),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("playerDecks")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    return existing;
  },
});

export const saveDeck = mutation({
  args: {
    userId: v.id("users"),
    slot1: v.optional(v.id("cards")),
    slot2: v.optional(v.id("cards")),
    slot3: v.optional(v.id("cards")),
    slot4: v.optional(v.id("cards")),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("playerDecks")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, {
        slot1: args.slot1,
        slot2: args.slot2,
        slot3: args.slot3,
        slot4: args.slot4,
      });
    } else {
      await ctx.db.insert("playerDecks", {
        userId: args.userId,
        slot1: args.slot1,
        slot2: args.slot2,
        slot3: args.slot3,
        slot4: args.slot4,
      });
    }
  },
});
