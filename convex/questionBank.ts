import { v } from "convex/values";
import { query, action } from "./_generated/server";
import { allQuestions, type BankQuestion } from "./data/questionBank";

function getRandomQuestions(
  count: number,
  filters: {
    level?: string;
    type?: string;
    excludeIds?: number[];
  }
): BankQuestion[] {
  let filtered = allQuestions;

  if (filters.level) {
    filtered = filtered.filter((q) => q.level === filters.level);
  }
  if (filters.type) {
    filtered = filtered.filter((q) => q.type === filters.type);
  }
  if (filters.excludeIds && filters.excludeIds.length > 0) {
    filtered = filtered.filter((q) => !filters.excludeIds!.includes(q.id));
  }

  // Shuffle and pick
  const shuffled = [...filtered].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export const getBattleQuestion = query({
  args: {
    cardType: v.string(),
    playerLevel: v.string(),
  },
  returns: v.any(),
  handler: async (_ctx, args) => {
    const level = args.playerLevel as "A1" | "A2" | "B1";
    const type = args.cardType as "Grammar" | "Vocabulary" | "General";

    // Try exact match first
    let questions = getRandomQuestions(5, { level, type });

    // If not enough, try same level any type
    if (questions.length < 3) {
      questions = getRandomQuestions(5, { level });
    }

    // If still not enough, any level same type
    if (questions.length < 3) {
      questions = getRandomQuestions(5, { type });
    }

    // Final fallback: any question
    if (questions.length === 0) {
      questions = getRandomQuestions(5, {});
    }

    const q = questions[0];
    return {
      id: q.id,
      task_type: q.task_type,
      instruction: q.instruction,
      options: q.options,
      correct_answer: q.correct_answer,
    };
  },
});

// Action version - gives truly random question each call (no caching)
export const getRandomBattleQuestion = action({
  args: {
    cardType: v.string(),
    playerLevel: v.string(),
    usedIds: v.array(v.number()),
  },
  returns: v.any(),
  handler: async (_ctx, args) => {
    const level = args.playerLevel as "A1" | "A2" | "B1";
    const type = args.cardType as "Grammar" | "Vocabulary" | "General";
    const usedIds = args.usedIds || [];

    // Try exact match excluding used
    let questions = getRandomQuestions(10, { level, type, excludeIds: usedIds });

    // If not enough, same level any type excluding used
    if (questions.length < 3) {
      questions = getRandomQuestions(10, { level, excludeIds: usedIds });
    }

    // If still not enough, same type any level excluding used
    if (questions.length < 3) {
      questions = getRandomQuestions(10, { type, excludeIds: usedIds });
    }

    // Final fallback: any unused question
    if (questions.length === 0) {
      questions = getRandomQuestions(10, { excludeIds: usedIds });
    }

    // Absolute fallback: any random question (allow repeats if exhausted)
    if (questions.length === 0) {
      questions = getRandomQuestions(5, {});
    }

    const q = questions[0];
    return {
      id: q.id,
      task_type: q.task_type,
      instruction: q.instruction,
      options: q.options,
      correct_answer: q.correct_answer,
    };
  },
});

export const getDailyTasks = query({
  args: {
    taskType: v.string(),
    playerLevel: v.string(),
    count: v.number(),
  },
  returns: v.any(),
  handler: async (_ctx, args) => {
    const level = args.playerLevel as "A1" | "A2" | "B1";
    const type = args.taskType as "Grammar" | "Vocabulary" | "General" | "Daily Mistakes" | "Battle Mistakes";

    let filterType: string | undefined = type;
    if (type === "Daily Mistakes" || type === "Battle Mistakes") {
      filterType = "Grammar";
    }

    let questions = getRandomQuestions(args.count, { level, type: filterType });

    if (questions.length < args.count) {
      questions = getRandomQuestions(args.count, { level });
    }
    if (questions.length < args.count) {
      questions = getRandomQuestions(args.count, { type: filterType });
    }
    if (questions.length < args.count) {
      questions = getRandomQuestions(args.count, {});
    }

    return questions.slice(0, args.count).map((q) => ({
      id: q.id,
      task_type: q.task_type,
      instruction: q.instruction,
      options: q.options,
      correct_answer: q.correct_answer,
    }));
  },
});

export const getQuestionCount = query({
  args: {},
  returns: v.number(),
  handler: async () => {
    return allQuestions.length;
  },
});
