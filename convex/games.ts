import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// --- Game Lifecycle ---

export const createGame = mutation({
  args: { player1Id: v.id("users"), isPrivate: v.optional(v.boolean()) },
  returns: v.id("games"),
  handler: async (ctx, args) => {
    const gameId = await ctx.db.insert("games", {
      player1Id: args.player1Id,
      player2Id: undefined,
      status: "waiting",
      player1Health: 3,
      player2Health: 3,
      player1Mana: 5,
      player2Mana: 5,
      currentTurn: "player1",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    return gameId;
  },
});

export const joinGame = mutation({
  args: {
    gameId: v.id("games"),
    player2Id: v.id("users"),
  },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    const game = await ctx.db.get(args.gameId);
    if (!game || game.status !== "waiting" || game.player2Id) return false;
    await ctx.db.patch(args.gameId, {
      player2Id: args.player2Id,
      status: "playing",
      updatedAt: Date.now(),
    });
    return true;
  },
});

export const joinGameByCode = mutation({
  args: {
    code: v.string(),
    player2Id: v.id("users"),
  },
  returns: v.union(v.id("games"), v.null()),
  handler: async (ctx, args) => {
    // code is the game ID string
    try {
      const gameId = args.code as any;
      const game = await ctx.db.get(gameId) as any;
      if (!game || game.status !== "waiting" || game.player2Id) return null;
      await ctx.db.patch(gameId, {
        player2Id: args.player2Id,
        status: "playing",
        updatedAt: Date.now(),
      });
      return gameId;
    } catch (e) {
      return null;
    }
  },
});

export const findOrCreateGame = mutation({
  args: { playerId: v.id("users") },
  returns: v.id("games"),
  handler: async (ctx, args) => {
    const waiting = await ctx.db
      .query("games")
      .withIndex("by_status", (q) => q.eq("status", "waiting"))
      .filter((q) => q.neq(q.field("player1Id"), args.playerId))
      .first();

    if (waiting) {
      await ctx.db.patch(waiting._id, {
        player2Id: args.playerId,
        status: "playing",
        updatedAt: Date.now(),
      });
      return waiting._id;
    }

    return await ctx.db.insert("games", {
      player1Id: args.playerId,
      player2Id: undefined,
      status: "waiting",
      player1Health: 3,
      player2Health: 3,
      player1Mana: 5,
      player2Mana: 5,
      currentTurn: "player1",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});

export const getGame = query({
  args: { gameId: v.id("games") },
  returns: v.any(),
  handler: async (ctx, args) => {
    return await ctx.db.get(args.gameId);
  },
});

export const playCard = mutation({
  args: {
    gameId: v.id("games"),
    playerId: v.id("users"),
    manaCost: v.number(),
  },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    const game = await ctx.db.get(args.gameId);
    if (!game || game.status !== "playing") return false;

    const isPlayer1 = game.player1Id === args.playerId;
    const currentMana = isPlayer1 ? game.player1Mana : game.player2Mana;

    if (currentMana < args.manaCost) return false;

    const update: Record<string, any> = {};
    update[isPlayer1 ? "player1Mana" : "player2Mana"] = currentMana - args.manaCost;
    update.updatedAt = Date.now();
    await ctx.db.patch(args.gameId, update);
    return true;
  },
});

export const regenerateMana = mutation({
  args: { gameId: v.id("games") },
  handler: async (ctx, args) => {
    const game = await ctx.db.get(args.gameId);
    if (!game || game.status !== "playing") return;

    await ctx.db.patch(args.gameId, {
      player1Mana: Math.min(10, game.player1Mana + 1),
      player2Mana: Math.min(10, game.player2Mana + 1),
      updatedAt: Date.now(),
    });
  },
});

export const submitAnswer = mutation({
  args: {
    gameId: v.id("games"),
    playerId: v.id("users"),
    isCorrect: v.boolean(),
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const game = await ctx.db.get(args.gameId);
    if (!game || game.status !== "playing") return null;

    const isPlayer1 = game.player1Id === args.playerId;
    let p1Health = game.player1Health;
    let p2Health = game.player2Health;
    let status = game.status;
    let winner: string | undefined;

    if (isPlayer1) {
      if (args.isCorrect) {
        p2Health = Math.max(0, p2Health - 1);
      } else {
        p1Health = Math.max(0, p1Health - 1);
      }
    } else {
      if (args.isCorrect) {
        p1Health = Math.max(0, p1Health - 1);
      } else {
        p2Health = Math.max(0, p2Health - 1);
      }
    }

    if (p1Health <= 0) {
      status = "finished";
      winner = "player2";
    } else if (p2Health <= 0) {
      status = "finished";
      winner = "player1";
    }

    await ctx.db.patch(args.gameId, {
      player1Health: p1Health,
      player2Health: p2Health,
      status,
      winner,
      updatedAt: Date.now(),
    });

    return { p1Health, p2Health, status, winner };
  },
});

export const deleteGame = mutation({
  args: { gameId: v.id("games") },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.gameId);
  },
});

export const createAIGame = mutation({
  args: { player1Id: v.id("users") },
  returns: v.id("games"),
  handler: async (ctx, args) => {
    const gameId = await ctx.db.insert("games", {
      player1Id: args.player1Id,
      player2Id: undefined,
      status: "playing",
      player1Health: 3,
      player2Health: 3,
      player1Mana: 5,
      player2Mana: 5,
      currentTurn: "player1",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    return gameId;
  },
});

export const finishGameAndUpdateLeaderboard = mutation({
  args: {
    gameId: v.id("games"),
    winner: v.string(),
  },
  handler: async (ctx, args) => {
    const game = await ctx.db.get(args.gameId);
    if (!game) return;

    const p1TrophyChange = args.winner === 'player1' ? 30 : -25;
    const p2TrophyChange = args.winner === 'player2' ? 30 : -25;

    await ctx.db.patch(args.gameId, {
      status: "finished",
      winner: args.winner,
      player1TrophyChange: p1TrophyChange,
      player2TrophyChange: p2TrophyChange,
      updatedAt: Date.now(),
    });

    // Update player 1
    const p1 = await ctx.db.get(game.player1Id);
    if (p1) {
      const newTrophies = Math.max(0, (p1.trophies || 0) + p1TrophyChange);
      await ctx.db.patch(game.player1Id, {
        trophies: newTrophies,
        coins: (p1.coins || 0) + (args.winner === 'player1' ? 100 : 50),
      });
      const existing1 = await ctx.db.query("leaderboard")
        .filter((q) => q.and(q.eq(q.field("userId"), game.player1Id), q.eq(q.field("region"), "international")))
        .first();
      if (existing1) {
        await ctx.db.patch(existing1._id, { trophies: newTrophies, streak: p1.streak || 0, updatedAt: Date.now() });
      } else {
        await ctx.db.insert("leaderboard", {
          userId: game.player1Id, name: p1.name, trophies: newTrophies,
          streak: p1.streak || 0, region: "international", updatedAt: Date.now(),
        });
      }
    }

    // Update player 2
    if (game.player2Id) {
      const p2 = await ctx.db.get(game.player2Id);
      if (p2) {
        const newTrophies2 = Math.max(0, (p2.trophies || 0) + p2TrophyChange);
        await ctx.db.patch(game.player2Id, {
          trophies: newTrophies2,
          coins: (p2.coins || 0) + (args.winner === 'player2' ? 100 : 50),
        });
        const existing2 = await ctx.db.query("leaderboard")
          .filter((q) => q.and(q.eq(q.field("userId"), game.player2Id), q.eq(q.field("region"), "international")))
          .first();
        if (existing2) {
          await ctx.db.patch(existing2._id, { trophies: newTrophies2, streak: p2.streak || 0, updatedAt: Date.now() });
        } else {
          await ctx.db.insert("leaderboard", {
            userId: game.player2Id, name: p2.name, trophies: newTrophies2,
            streak: p2.streak || 0, region: "international", updatedAt: Date.now(),
          });
        }
      }
    }
  },
});
