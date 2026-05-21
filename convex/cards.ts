import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

export const list = query({
  args: {},
  returns: v.array(v.any()),
  handler: async (ctx) => {
    return await ctx.db.query("cards").take(100);
  },
});

export const seed = mutation({
  args: {},
  returns: v.array(v.id("cards")),
  handler: async (ctx) => {
    const existing = await ctx.db.query("cards").take(1);
    if (existing.length > 0) return [];

    const defaultCards = [
      // A1 Grammar (4 cards)
      { name: "A1 Grammar", src: "grammar", mana: 4, type: "Grammar", description: "Present Simple Tense tasks", level: "A1", rarity: "Common" },
      { name: "A1 Articles", src: "articles", mana: 2, type: "Grammar", description: "a, an, the articles", level: "A1", rarity: "Common" },
      { name: "A1 Prepositions", src: "prepositions", mana: 3, type: "Grammar", description: "in, on, at prepositions", level: "A1", rarity: "Common" },
      { name: "A1 Questions", src: "questions", mana: 3, type: "Grammar", description: "Wh- questions formation", level: "A1", rarity: "Rare" },

      // A1 Vocabulary (6 cards)
      { name: "A1 Verbs", src: "verbs", mana: 3, type: "Vocabulary", description: "Action Verbs tasks", level: "A1", rarity: "Common" },
      { name: "A1 Adjectives", src: "adjectives", mana: 2, type: "Vocabulary", description: "Adjectives tasks", level: "A1", rarity: "Common" },
      { name: "A1 Nouns", src: "nouns", mana: 1, type: "Vocabulary", description: "Countable/Uncountable nouns", level: "A1", rarity: "Common" },
      { name: "A1 Food", src: "food", mana: 2, type: "Vocabulary", description: "Food and drinks vocabulary", level: "A1", rarity: "Common" },
      { name: "A1 Family", src: "family", mana: 2, type: "Vocabulary", description: "Family members words", level: "A1", rarity: "Common" },
      { name: "A1 Colors", src: "colors", mana: 1, type: "Vocabulary", description: "Colors and shapes", level: "A1", rarity: "Common" },

      // A2 Grammar (4 cards)
      { name: "A2 Grammar", src: "grammar2", mana: 5, type: "Grammar", description: "Past Simple Tense tasks", level: "A2", rarity: "Rare" },
      { name: "A2 Present Continuous", src: "continuous", mana: 4, type: "Grammar", description: "Present Continuous tense", level: "A2", rarity: "Rare" },
      { name: "A2 Future", src: "future", mana: 4, type: "Grammar", description: "Going to / Will future", level: "A2", rarity: "Rare" },
      { name: "A2 Comparatives", src: "comparatives", mana: 3, type: "Grammar", description: "Comparative & Superlative", level: "A2", rarity: "Rare" },

      // A2 Vocabulary (4 cards)
      { name: "A2 Nouns", src: "nouns2", mana: 3, type: "Vocabulary", description: "Advanced noun forms", level: "A2", rarity: "Rare" },
      { name: "A2 Travel", src: "travel", mana: 3, type: "Vocabulary", description: "Travel and transport", level: "A2", rarity: "Rare" },
      { name: "A2 Weather", src: "weather", mana: 2, type: "Vocabulary", description: "Weather expressions", level: "A2", rarity: "Rare" },
      { name: "A2 Emotions", src: "emotions", mana: 2, type: "Vocabulary", description: "Feelings and emotions", level: "A2", rarity: "Rare" },

      // B1 Grammar (3 cards)
      { name: "B1 Grammar", src: "grammar3", mana: 6, type: "Grammar", description: "Present Perfect tasks", level: "B1", rarity: "Epic" },
      { name: "B1 Conditionals", src: "conditionals", mana: 5, type: "Grammar", description: "First & Second Conditional", level: "B1", rarity: "Epic" },
      { name: "B1 Passives", src: "passives", mana: 5, type: "Grammar", description: "Passive voice sentences", level: "B1", rarity: "Epic" },

      // B1 Vocabulary (3 cards)
      { name: "B1 Phrasals", src: "phrasals", mana: 4, type: "Vocabulary", description: "Phrasal verbs", level: "B1", rarity: "Epic" },
      { name: "B1 Idioms", src: "idioms", mana: 4, type: "Vocabulary", description: "Common English idioms", level: "B1", rarity: "Epic" },
      { name: "B1 Collocations", src: "collocations", mana: 3, type: "Vocabulary", description: "Word collocations", level: "B1", rarity: "Epic" },

      // Legendary cards
      { name: "Legendary Grammar", src: "legendary_g", mana: 8, type: "Grammar", description: "Mixed tenses master challenge", level: "B2", rarity: "Legendary" },
      { name: "Legendary Vocab", src: "legendary_v", mana: 7, type: "Vocabulary", description: "Advanced synonym mastery", level: "B2", rarity: "Legendary" },
    ];

    const ids = [];
    for (const c of defaultCards) {
      ids.push(await ctx.db.insert("cards", c));
    }
    return ids;
  },
});
