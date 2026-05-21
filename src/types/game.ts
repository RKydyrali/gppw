export interface CardData {
  _id: string;
  name: string;
  src: string;
  mana: number;
  type: "Grammar" | "Vocabulary" | "General";
  description: string;
  level: string;
}

export interface GameTask {
  id: number;
  task_type: string;
  instruction: string;
  options?: string[];
  correct_answer: string;
}

export interface UserStats {
  _id: string;
  name: string;
  avatar?: string;
  trophies: number;
  coins: number;
  diamonds: number;
  streak: number;
  level: string;
  xp: number;
  mistakeMemory: string[];
  topics: string[];
}

export interface GameState {
  _id: string;
  player1Id: string;
  player2Id?: string;
  status: "waiting" | "playing" | "finished";
  player1Health: number;
  player2Health: number;
  player1Mana: number;
  player2Mana: number;
  currentTurn: string;
  winner?: string;
  player1TrophyChange?: number;
  player2TrophyChange?: number;
}

export interface LeaderboardEntry {
  _id: string;
  userId: string;
  name: string;
  trophies: number;
  streak: number;
  region: string;
}

export interface ChatMessage {
  _id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  text: string;
  isAi: boolean;
  createdAt: number;
}
