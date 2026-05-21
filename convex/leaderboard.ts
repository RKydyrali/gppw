import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const updateLeaderboard = mutation({
  args: {
    userId: v.id("users"),
    name: v.string(),
    trophies: v.number(),
    streak: v.number(),
    region: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("leaderboard")
      .filter((q) =>
        q.and(
          q.eq(q.field("userId"), args.userId),
          q.eq(q.field("region"), args.region)
        )
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        trophies: args.trophies,
        streak: args.streak,
        updatedAt: Date.now(),
      });
    } else {
      await ctx.db.insert("leaderboard", {
        ...args,
        updatedAt: Date.now(),
      });
    }
  },
});

export const getLeaderboard = query({
  args: {
    region: v.string(),
    type: v.string(), // "trophies" or "streak"
  },
  returns: v.array(v.any()),
  handler: async (ctx, args) => {
    const index = args.type === "streak" ? "by_region_streak" : "by_region_trophies";
    const results = await ctx.db
      .query("leaderboard")
      .withIndex(index, (q) => q.eq("region", args.region))
      .order("desc")
      .take(50);
    return results;
  },
});
