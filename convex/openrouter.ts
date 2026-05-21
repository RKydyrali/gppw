import { v } from "convex/values";
import { action } from "./_generated/server";

declare const process: { env: { OPENROUTER_API_KEY?: string } };

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

const PRIMARY_MODEL = "openai/gpt-4o-mini";
const FALLBACK_MODELS = [
  "stepfun/stepfun-3.5-flash",
  "openai/gpt-oss-120b",
];

interface GeneratedTask {
  id: number;
  task_type: string;
  instruction: string;
  options?: string[];
  correct_answer: string;
}

async function callOpenRouter(
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const res = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPENROUTER_API_KEY}`,
      "HTTP-Referer": "https://fighton.game",
      "X-Title": "FIGHTON",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 800,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OpenRouter error (${model}): ${res.status} ${text}`);
  }

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error(`Empty response from ${model}`);
  return content;
}

async function generateWithFallback(
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const models = [PRIMARY_MODEL, ...FALLBACK_MODELS];
  let lastError: Error | null = null;

  for (const model of models) {
    try {
      const result = await callOpenRouter(model, systemPrompt, userPrompt);
      return result;
    } catch (err: any) {
      lastError = err;
      console.error(`Model ${model} failed:`, err.message);
    }
  }

  throw lastError || new Error("All AI models failed");
}

function parseTasks(raw: string): GeneratedTask[] {
  const cleaned = raw
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();
  const parsed = JSON.parse(cleaned);
  if (!Array.isArray(parsed)) throw new Error("Response is not an array");
  return parsed;
}

export const generateBattleQuestion = action({
  args: {
    cardType: v.string(),
    playerLevel: v.string(),
    mistakeMemory: v.array(v.string()),
    topics: v.array(v.string()),
  },
  returns: v.any(),
  handler: async (_ctx, args): Promise<GeneratedTask> => {
    const systemPrompt = `You are a personalized English language tutor AI. Your responses must be concise and targeted. Generate exactly 1 task as a JSON object.`;

    const userPrompt = `
Generate 1 English language task for a student at level ${args.playerLevel}.
The card played is type: ${args.cardType}.
The student's recorded mistakes: ${args.mistakeMemory.join(", ")}.
Relevant topics: ${args.topics.join(", ")}.

Task type rules:
- If cardType is "Vocabulary": use "Multiple Choice" with 4 options (one correct).
- If cardType is "Grammar": use "Correction" or "Fill in the Blank".
- Otherwise: use any of "Multiple Choice", "Correction", "Fill in the Blank".

The instruction must be limited to 5-8 words if possible.

Return ONLY a JSON array with 1 object in this exact format:
[
  {
    "id": 1,
    "task_type": "Multiple Choice",
    "instruction": "...",
    "options": ["...", "...", "...", "..."],
    "correct_answer": "..."
  }
]
`;

    const raw = await generateWithFallback(systemPrompt, userPrompt);
    const tasks = parseTasks(raw);
    return tasks[0];
  },
});

export const generateDailyTasks = action({
  args: {
    taskType: v.string(),
    playerLevel: v.string(),
    mistakeMemory: v.array(v.string()),
    topics: v.array(v.string()),
    count: v.number(),
  },
  returns: v.any(),
  handler: async (_ctx, args): Promise<GeneratedTask[]> => {
    const systemPrompt = `You are a personalized English language tutor AI. Generate concise tasks.`;

    let taskFormatInstruction = "";
    let systemPromptType = "";

    if (args.taskType === "Vocabulary") {
      taskFormatInstruction = `The instruction must present one English word, and 'options' must be 4 distinct translation choices (one correct) in Russian.`;
      systemPromptType = "Multiple Choice";
    } else if (args.taskType === "Grammar" || args.taskType === "Daily Mistakes" || args.taskType === "Battle Mistakes") {
      taskFormatInstruction = `Focus ONLY on applying the grammar rules related to the player's mistakes.`;
      systemPromptType = "Correction, Fill in the Blank";
    } else {
      taskFormatInstruction = `Generate Fill in the Blank tasks only. The content must be general knowledge.`;
      systemPromptType = "Fill in the Blank";
    }

    const userPrompt = `
Generate ${args.count} English language tasks for level ${args.playerLevel}.
Task focus: ${args.taskType}. ${taskFormatInstruction}
Player mistakes: ${args.mistakeMemory.join(", ")}.
Topics: ${args.topics.join(", ")}.
Allowed types: ${systemPromptType}.

The instruction should be 5-6 words where possible.

Return ONLY a JSON array:
[
  { "id": 1, "task_type": "...", "instruction": "...", "options": ["..."], "correct_answer": "..." },
  ...
]
`;

    const raw = await generateWithFallback(systemPrompt, userPrompt);
    return parseTasks(raw);
  },
});

export const generateChatResponse = action({
  args: {
    context: v.string(), // "clan" or "friend"
    userText: v.string(),
  },
  returns: v.string(),
  handler: async (_ctx, args): Promise<string> => {
    const systemPrompt =
      args.context === "clan"
        ? `You are an AI-moderator of a gaming clan. Answer player questions, maintain order, speak in a slightly robotic but friendly style. Be concise (1-2 sentences).`
        : `You are imitating a friend in a mobile game. Answer very informally, briefly (one sentence), use gaming slang (e.g., "let's battle", "need help?", "cool", "gg wp"). Do NOT say you are AI.`;

    const raw = await generateWithFallback(systemPrompt, args.userText);
    return raw.trim();
  },
});
