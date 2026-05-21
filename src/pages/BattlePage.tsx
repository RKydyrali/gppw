import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, Droplets, Trophy, CircleDollarSign, CheckCircle, XCircle, Bot, Users, Copy, Check, Sword, Zap } from 'lucide-react';
import { useGuestAuth } from '../hooks/useGuestAuth';
import { useMutation, useAction, useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import type { GameTask } from '../types/game';
import {
  DndContext,
  useDraggable,
  useDroppable,
  type DragEndEvent,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';

const MAX_MANA = 10;
const MANA_REGEN_MS = 1000;
const MATCH_TIMEOUT_MS = 8000; // 8 seconds then fallback to AI

const ALL_CARDS = [
  { id: "g1", name: "A1 Grammar", src: "📚", mana: 4, type: "Grammar", desc: "Present Simple tasks", color: "from-purple-600 to-purple-800", rarity: "Common" },
  { id: "v1", name: "A1 Verbs", src: "🏃", mana: 3, type: "Vocabulary", desc: "Action Verbs", color: "from-blue-600 to-blue-800", rarity: "Common" },
  { id: "a1", name: "A1 Adjectives", src: "✨", mana: 2, type: "Vocabulary", desc: "Adjectives", color: "from-green-600 to-green-800", rarity: "Common" },
  { id: "n1", name: "A1 Nouns", src: "📦", mana: 1, type: "Vocabulary", desc: "Nouns", color: "from-orange-600 to-orange-800", rarity: "Common" },
  { id: "v2", name: "A2 Verbs", src: "🎯", mana: 2, type: "Vocabulary", desc: "State Verbs", color: "from-teal-600 to-teal-800", rarity: "Rare" },
  { id: "g2", name: "A2 Grammar", src: "📝", mana: 5, type: "Grammar", desc: "Past Simple", color: "from-red-600 to-red-800", rarity: "Rare" },
  { id: "g3", name: "B1 Grammar", src: "📖", mana: 6, type: "Grammar", desc: "Present Perfect", color: "from-indigo-600 to-indigo-800", rarity: "Epic" },
  { id: "v3", name: "B1 Vocab", src: "🔗", mana: 4, type: "Vocabulary", desc: "Phrasal verbs", color: "from-cyan-600 to-cyan-800", rarity: "Epic" },
];

const RARITY_BORDERS: Record<string, string> = {
  Common: 'border-gray-500',
  Rare: 'border-blue-400',
  Epic: 'border-purple-400',
  Legendary: 'border-[#ffd700]',
};

interface AiState {
  hand: typeof ALL_CARDS;
  mana: number;
  health: number;
  name: string;
  avatar: string;
}

function drawHand(): typeof ALL_CARDS {
  const shuffled = [...ALL_CARDS].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, 4);
}

function drawCard(hand: typeof ALL_CARDS, playedId: string): typeof ALL_CARDS {
  const remaining = ALL_CARDS.filter((c) => !hand.find((h) => h.id === c.id) && c.id !== playedId);
  const newCard = remaining[Math.floor(Math.random() * remaining.length)] || ALL_CARDS[0];
  return hand.filter((c) => c.id !== playedId).concat(newCard);
}

function DraggableCard({ card, disabled }: { card: typeof ALL_CARDS[0]; disabled?: boolean }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: card.id,
    disabled,
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 50 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`relative w-16 h-20 rounded-xl bg-gradient-to-br ${card.color} border-2 ${
        disabled ? 'border-[#4a3060] opacity-40 cursor-not-allowed' : RARITY_BORDERS[card.rarity]
      } flex flex-col items-center justify-center cursor-grab active:cursor-grabbing transition-all hover:scale-105`}
    >
      <span className="text-2xl">{card.src}</span>
      <span className="text-[7px] text-white/80 font-bold mt-0.5 text-center px-0.5">{card.name}</span>
      <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#00bfff] flex items-center justify-center border-2 border-[#1a0f2e]">
        <span className="text-[10px] font-bold text-white">{card.mana}</span>
      </div>
      <div className="card-tooltip">
        <span className="text-[#00bfff] font-bold">💧 {card.mana} Mana</span>
        <p className="text-white text-xs mt-1">{card.desc}</p>
      </div>
    </div>
  );
}

function PlayField() {
  const { setNodeRef, isOver } = useDroppable({ id: 'play-field' });

  return (
    <div
      ref={setNodeRef}
      className={`w-3/4 h-40 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center transition-all ${
        isOver ? 'border-[#ffd700] bg-[#ffd700]/10 scale-105' : 'border-[#4a3060] bg-[#1a0f2e]/50'
      }`}
    >
      <div className="text-5xl mb-2">⚔️</div>
      <span className="text-[#a080c0] text-sm font-bold">{isOver ? 'DROP TO PLAY!' : 'Drag card here to play'}</span>
    </div>
  );
}

export default function BattlePage() {
  const navigate = useNavigate();
  const { userId, user, isReady } = useGuestAuth();

  // Game mode
  const [gameMode, setGameMode] = useState<'menu' | 'matching' | 'creating' | 'playing'>('menu');
  const [gameId, setGameId] = useState<string | null>(null);
  const [isAiGame, setIsAiGame] = useState(false);
  const [roomCode, setRoomCode] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

  // Convex
  const findOrCreateGame = useMutation(api.games.findOrCreateGame);
  const createGame = useMutation(api.games.createGame);
  const createAIGame = useMutation(api.games.createAIGame);
  const joinGameByCode = useMutation(api.games.joinGameByCode);

  const finishGame = useMutation(api.games.finishGameAndUpdateLeaderboard);
  const deleteGame = useMutation(api.games.deleteGame);
  const generateBattleQuestion = useAction(api.openrouter.generateBattleQuestion);
  const getRandomBankQuestion = useAction(api.questionBank.getRandomBattleQuestion);

  // Real-time game state (for PvP)
  const game = useQuery(api.games.getGame, gameId ? { gameId: gameId as any } : 'skip');

  // Player state
  const [playerMana, setPlayerMana] = useState(5);
  const [playerHealth, setPlayerHealth] = useState(3);
  const [hand, setHand] = useState(ALL_CARDS.slice(0, 4));

  // AI state
  const [ai, setAi] = useState<AiState>({
    hand: drawHand(),
    mana: 5,
    health: 3,
    name: 'AI_Opponent',
    avatar: '🤖',
  });
  const [aiAction, setAiAction] = useState<string | null>(null);

  // Turn system
  const [currentTurn, setCurrentTurn] = useState<'player' | 'ai'>('player');
  const [turnCount, setTurnCount] = useState(1);

  // Used questions tracker (prevents repeats)
  const [usedQuestionIds, setUsedQuestionIds] = useState<number[]>([]);

  // Question modal
  const [showQuestion, setShowQuestion] = useState(false);
  const [loadingQuestion, setLoadingQuestion] = useState(false);
  const [currentTask, setCurrentTask] = useState<GameTask | null>(null);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [inputAnswer, setInputAnswer] = useState('');

  // Game over
  const [showGameOver, setShowGameOver] = useState(false);
  const [gameResult, setGameResult] = useState<'win' | 'loss'>('loss');

  // Notifications
  const [notification, setNotification] = useState<{title: string, message: string, type: 'success' | 'error' | 'info'} | null>(null);

  // Matchmaking timeout ref
  const matchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const aiTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const manaTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const showNotif = useCallback((title: string, message: string, type: 'success' | 'error' | 'info') => {
    setNotification({ title, message, type });
    setTimeout(() => setNotification(null), 2500);
  }, []);

  // Mana regeneration for both player and AI
  useEffect(() => {
    if (gameMode !== 'playing') return;
    manaTimerRef.current = setInterval(() => {
      setPlayerMana((m) => Math.min(MAX_MANA, m + 1));
      setAi((prev) => ({ ...prev, mana: Math.min(MAX_MANA, prev.mana + 1) }));
    }, MANA_REGEN_MS);
    return () => {
      if (manaTimerRef.current) clearInterval(manaTimerRef.current);
    };
  }, [gameMode]);

  // Watch for game over (PvP)
  useEffect(() => {
    if (game && game.status === 'finished') {
      const isPlayer1 = game.player1Id === userId;
      const won = game.winner === (isPlayer1 ? 'player1' : 'player2');
      setGameResult(won ? 'win' : 'loss');
      setShowGameOver(true);
      setGameMode('menu');
    }
  }, [game, userId]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (matchTimerRef.current) clearTimeout(matchTimerRef.current);
      if (aiTimerRef.current) clearTimeout(aiTimerRef.current);
      if (manaTimerRef.current) clearInterval(manaTimerRef.current);
    };
  }, []);

  const startMatchmaking = async () => {
    if (!userId) return;
    setGameMode('matching');
    try {
      const gid = await findOrCreateGame({ playerId: userId });
      setGameId(gid);
      setIsAiGame(false);

      // Set timeout: if no opponent joins in 8s, fallback to AI
      matchTimerRef.current = setTimeout(async () => {
        const currentGame = game;
        if (!currentGame || currentGame.status === 'waiting' || !currentGame.player2Id) {
          showNotif('No opponent found', 'Starting match with AI...', 'info');
          try { await deleteGame({ gameId: gid as any }); } catch (e) {}
          startAIGameInternal();
        }
      }, MATCH_TIMEOUT_MS);
    } catch (err) {
      setGameMode('menu');
      showNotif('Error', 'Failed to find match', 'error');
    }
  };

  const createRoom = async () => {
    if (!userId) return;
    setGameMode('creating');
    try {
      const gid = await createGame({ player1Id: userId, isPrivate: true });
      setGameId(gid);
      setRoomCode(gid);
      setIsAiGame(false);
    } catch (err) {
      setGameMode('menu');
      showNotif('Error', 'Failed to create room', 'error');
    }
  };

  const joinRoom = async () => {
    if (!userId || !joinCode.trim()) return;
    setGameMode('matching');
    try {
      const gid = await joinGameByCode({ code: joinCode.trim(), player2Id: userId });
      if (gid) {
        setGameId(gid);
        setIsAiGame(false);
        setGameMode('playing');
        resetLocalState();
      } else {
        setGameMode('menu');
        showNotif('Error', 'Invalid room code or room full', 'error');
      }
    } catch (err) {
      setGameMode('menu');
      showNotif('Error', 'Failed to join room', 'error');
    }
  };

  const startAIGame = async () => {
    if (!userId) return;
    startAIGameInternal();
  };

  const startAIGameInternal = async () => {
    try {
      const gid = await createAIGame({ player1Id: userId! });
      setGameId(gid);
      setIsAiGame(true);
      setGameMode('playing');
      resetLocalState();
      setAi({
        hand: drawHand(),
        mana: 5,
        health: 3,
        name: 'AI_Opponent',
        avatar: '🤖',
      });
      setCurrentTurn('player');
      setTurnCount(1);
    } catch (err) {
      showNotif('Error', 'Failed to start AI game', 'error');
    }
  };

  const resetLocalState = () => {
    setPlayerMana(5);
    setPlayerHealth(3);
    setHand(ALL_CARDS.slice(0, 4));
    setCurrentTurn('player');
    setTurnCount(1);
  };

  const checkGameOver = (pHealth: number, aiHealth: number) => {
    if (pHealth <= 0) {
      setGameResult('loss');
      setShowGameOver(true);
      setGameMode('menu');
      if (gameId) finishGame({ gameId: gameId as any, winner: 'player2' }).catch(() => {});
      return true;
    }
    if (aiHealth <= 0) {
      setGameResult('win');
      setShowGameOver(true);
      setGameMode('menu');
      if (gameId) finishGame({ gameId: gameId as any, winner: 'player1' }).catch(() => {});
      return true;
    }
    return false;
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || over.id !== 'play-field') return;
    if (currentTurn !== 'player') {
      showNotif('Wait!', "It's not your turn", 'info');
      return;
    }

    const cardId = active.id as string;
    const card = ALL_CARDS.find((c) => c.id === cardId);
    if (!card) return;

    await playerPlayCard(card);
  };

  const playerPlayCard = async (card: typeof ALL_CARDS[0]) => {
    if (currentTurn !== 'player') {
      showNotif('Wait!', "It's the AI's turn", 'info');
      return;
    }
    if (playerMana < card.mana) {
      showNotif('Not enough mana!', `Need ${card.mana} mana`, 'error');
      return;
    }

    setPlayerMana((m) => m - card.mana);
    setHand((prev) => drawCard(prev, card.id));

    // Generate question
    setShowQuestion(true);
    setLoadingQuestion(true);
    setSelectedOption(null);
    setInputAnswer('');

    try {
      // Fetch random question from bank matching card type
      const task = await getRandomBankQuestion({
        cardType: card.type,
        playerLevel: user?.level || 'A1',
        usedIds: usedQuestionIds,
      });
      setCurrentTask(task as GameTask);
      setUsedQuestionIds((prev) => [...prev, (task as GameTask).id]);
    } catch (err) {
      // Fallback to AI if bank fails
      try {
        const task = await generateBattleQuestion({
          cardType: card.type,
          playerLevel: user?.level || 'A1',
          mistakeMemory: user?.mistakeMemory || [],
          topics: user?.topics || [],
        });
        setCurrentTask(task);
      } catch (aiErr) {
        setCurrentTask({
          id: 1,
          task_type: 'Multiple Choice',
          instruction: `(${card.type}) Choose the correct article: I see ___ cat.`,
          options: ['a', 'an', 'the', '-'],
          correct_answer: 'a',
        });
      }
    } finally {
      setLoadingQuestion(false);
    }
  };

  const checkAnswer = async () => {
    if (!currentTask) return;

    let userAnswer: string | null = null;
    if (currentTask.options) {
      userAnswer = selectedOption;
    } else {
      userAnswer = inputAnswer.trim();
    }

    if (!userAnswer) {
      showNotif('Wait!', 'Select or enter an answer', 'info');
      return;
    }

    const isCorrect = isAnswerCorrect(currentTask.correct_answer, userAnswer);

    if (isCorrect) {
      showNotif('Correct!', 'Nice shot! AI loses 1 HP.', 'success');
      setAi((prev) => {
        const newHealth = prev.health - 1;
        if (!checkGameOver(playerHealth, newHealth)) {
          // Switch to AI turn
          setCurrentTurn('ai');
          scheduleAiTurn();
        }
        return { ...prev, health: newHealth };
      });
    } else {
      showNotif('Wrong!', `Correct: ${currentTask.correct_answer}. You lose 1 HP.`, 'error');
      setPlayerHealth((h) => {
        const newHealth = h - 1;
        if (!checkGameOver(newHealth, ai.health)) {
          setCurrentTurn('ai');
          scheduleAiTurn();
        }
        return newHealth;
      });
    }

    setShowQuestion(false);
    setCurrentTask(null);
  };

  const scheduleAiTurn = () => {
    if (aiTimerRef.current) clearTimeout(aiTimerRef.current);
    aiTimerRef.current = setTimeout(() => {
      aiPlayTurn();
    }, 2000 + Math.random() * 2000);
  };

  const aiPlayTurn = () => {
    setAi((prevAi) => {
      // AI chooses a card it can afford
      const affordable = prevAi.hand.filter((c) => c.mana <= prevAi.mana);
      if (affordable.length === 0) {
        // AI skips turn, regen mana, back to player
        setAiAction('AI has no mana, skipping turn...');
        setTimeout(() => {
          setAiAction(null);
          setCurrentTurn('player');
          setTurnCount((t) => t + 1);
        }, 1500);
        return prevAi;
      }

      const card = affordable[Math.floor(Math.random() * affordable.length)];
      const newHand = drawCard(prevAi.hand, card.id);
      const newMana = prevAi.mana - card.mana;

      setAiAction(`AI plays ${card.name}!`);

      // AI answers question after delay
      setTimeout(() => {
        // AI accuracy varies: 50% - 85% based on card rarity
        const accuracy = card.rarity === 'Legendary' ? 0.85 : card.rarity === 'Epic' ? 0.75 : card.rarity === 'Rare' ? 0.65 : 0.55;
        const aiCorrect = Math.random() < accuracy;

        setAiAction(null);

        if (aiCorrect) {
          showNotif('AI answered correctly!', 'You lose 1 HP.', 'error');
          setPlayerHealth((h) => {
            const newHealth = h - 1;
            checkGameOver(newHealth, ai.health);
            return newHealth;
          });
        } else {
          showNotif('AI made a mistake!', 'AI loses 1 HP.', 'success');
          setAi((a) => {
            const newHealth = a.health - 1;
            checkGameOver(playerHealth, newHealth);
            return { ...a, health: newHealth };
          });
        }

        // Back to player turn
        setCurrentTurn('player');
        setTurnCount((t) => t + 1);
      }, 2000);

      return { ...prevAi, hand: newHand, mana: newMana };
    });
  };

  function isAnswerCorrect(correct: string, user: string): boolean {
    if (!user) return false;
    const cleanCorrect = String(correct).toLowerCase().trim().replace(/[.?,!]/g, '');
    const cleanUser = String(user).toLowerCase().trim().replace(/[.?,!]/g, '');
    return cleanCorrect.split(/[,/]/).map((s) => s.trim()).includes(cleanUser);
  }

  const handleGameOver = async () => {
    if (gameId) {
      try { await deleteGame({ gameId: gameId as any }); } catch (e) {}
    }
    setShowGameOver(false);
    setGameId(null);
    setGameMode('menu');
    navigate('/');
  };

  const copyRoomCode = () => {
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // PvP health from game state
  const pvpPlayerHealth = game?.player1Id === userId ? game?.player1Health : game?.player2Health ?? 3;
  const pvpOpponentHealth = game?.player1Id === userId ? game?.player2Health : game?.player1Health ?? 3;

  // Use local state for AI, game state for PvP
  const displayPlayerHealth = isAiGame ? playerHealth : pvpPlayerHealth;
  const displayOpponentHealth = isAiGame ? ai.health : pvpOpponentHealth;

  if (!isReady || !user) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-[#ffd700] text-xl animate-pulse">Loading battle...</div>
      </div>
    );
  }

  // Menu Screen
  if (gameMode === 'menu') {
    return (
      <div className="flex flex-col h-full items-center justify-center p-6 relative">
        <div className="absolute inset-0 opacity-5 pointer-events-none"
          style={{ backgroundImage: `radial-gradient(circle at 25% 25%, #ffd700 1px, transparent 1px)`, backgroundSize: '40px 40px' }}
        />
        <div className="text-6xl mb-4">⚔️</div>
        <h1 className="text-3xl font-bold text-[#ffd700] mb-2">Battle Arena</h1>
        <p className="text-[#a080c0] text-sm mb-8 text-center">Test your English skills against real players or AI!</p>

        <div className="w-full max-w-xs space-y-3">
          <button onClick={startMatchmaking}
            className="w-full py-4 rounded-xl bg-gradient-to-r from-[#ffd700] to-[#ff8c00] text-[#1a0f2e] font-bold text-lg flex items-center justify-center gap-2 hover:shadow-[0_0_30px_rgba(255,215,0,0.4)] transition-all">
            <Users className="w-6 h-6" />
            Quick Match (1v1)
          </button>

          <button onClick={createRoom}
            className="w-full py-4 rounded-xl bg-gradient-to-r from-[#4a3060] to-[#2d1b4e] text-[#f0e6ff] font-bold text-lg border-2 border-[#4a3060] flex items-center justify-center gap-2 hover:border-[#ffd700]/50 transition-all">
            <Sword className="w-6 h-6" />
            Create Room
          </button>

          <div className="flex gap-2">
            <input type="text" value={joinCode} onChange={(e) => setJoinCode(e.target.value)}
              placeholder="Enter room code..."
              className="flex-1 bg-[#0d0618] border border-[#4a3060] rounded-xl px-4 py-3 text-[#f0e6ff] text-sm focus:outline-none focus:border-[#ffd700]" />
            <button onClick={joinRoom} disabled={!joinCode.trim()}
              className="px-4 py-3 rounded-xl bg-[#2d1b4e] border border-[#4a3060] text-[#ffd700] font-bold hover:bg-[#3d2b5e] disabled:opacity-30">
              Join
            </button>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-[#4a3060]" /></div>
            <div className="relative flex justify-center text-xs"><span className="px-2 bg-[#0d0618] text-[#a080c0]">OR</span></div>
          </div>

          <button onClick={startAIGame}
            className="w-full py-4 rounded-xl bg-gradient-to-r from-[#1a3a1a] to-[#0d2a0d] text-[#44ff44] font-bold text-lg border-2 border-[#44ff44]/30 flex items-center justify-center gap-2 hover:border-[#44ff44] transition-all">
            <Bot className="w-6 h-6" />
            Play vs AI
          </button>
        </div>

        <div className="mt-8 flex items-center gap-4">
          <div className="flex items-center gap-1">
            <Trophy className="w-4 h-4 text-[#ffd700]" />
            <span className="text-[#f0e6ff] text-sm">{user.trophies || 0}</span>
          </div>
          <div className="flex items-center gap-1">
            <CircleDollarSign className="w-4 h-4 text-yellow-400" />
            <span className="text-[#f0e6ff] text-sm">{user.coins || 0}</span>
          </div>
        </div>
      </div>
    );
  }

  // Creating Room Screen
  if (gameMode === 'creating') {
    return (
      <div className="flex flex-col h-full items-center justify-center p-6">
        <div className="text-6xl mb-4">🏰</div>
        <h2 className="text-2xl font-bold text-[#ffd700] mb-2">Room Created!</h2>
        <p className="text-[#a080c0] text-sm mb-6">Share this code with your friend</p>

        <div className="bg-[#1a0f2e] border-2 border-[#ffd700] rounded-xl p-4 mb-4 flex items-center gap-3">
          <span className="text-[#ffd700] font-mono text-lg font-bold">{roomCode}</span>
          <button onClick={copyRoomCode} className="p-2 rounded-lg bg-[#2d1b4e] hover:bg-[#3d2b5e] transition-colors">
            {copied ? <Check className="w-4 h-4 text-[#44ff44]" /> : <Copy className="w-4 h-4 text-[#a080c0]" />}
          </button>
        </div>

        <div className="flex items-center gap-2 mb-6">
          <div className="w-3 h-3 rounded-full bg-[#44ff44] animate-pulse" />
          <span className="text-[#a080c0] text-sm">Waiting for opponent...</span>
        </div>

        {game?.player2Id && (
          <button onClick={() => { setGameMode('playing'); resetLocalState(); }}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#ffd700] to-[#ff8c00] text-[#1a0f2e] font-bold animate-bounce">
            Opponent joined! START →
          </button>
        )}

        <button onClick={() => { setGameMode('menu'); if (gameId) deleteGame({ gameId: gameId as any }); }}
          className="mt-4 text-[#a080c0] text-sm hover:text-white">
          Cancel
        </button>
      </div>
    );
  }

  // Matching Screen
  if (gameMode === 'matching') {
    return (
      <div className="flex flex-col h-full items-center justify-center">
        <div className="w-16 h-16 border-4 border-[#ffd700] border-t-transparent rounded-full animate-spin mb-4" />
        <h2 className="text-xl font-bold text-[#ffd700]">Finding opponent...</h2>
        <p className="text-[#a080c0] text-sm mt-2">Falling back to AI in a few seconds if no one joins</p>
        <button onClick={() => {
          setGameMode('menu');
          if (matchTimerRef.current) clearTimeout(matchTimerRef.current);
          if (gameId) deleteGame({ gameId: gameId as any });
        }} className="mt-6 px-4 py-2 rounded-xl bg-[#2d1b4e] border border-[#4a3060] text-[#a080c0] hover:text-white text-sm">
          Cancel
        </button>
      </div>
    );
  }

  // Playing Screen
  return (
    <DndContext onDragEnd={handleDragEnd}>
      <div className="flex flex-col h-full relative">
        {/* Turn indicator */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-20">
          <div className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${
            currentTurn === 'player' ? 'bg-[#ffd700] text-[#1a0f2e]' : 'bg-[#ff4444] text-white'
          }`}>
            <Zap className="w-3 h-3" />
            {currentTurn === 'player' ? 'YOUR TURN' : "AI'S TURN"}
          </div>
        </div>

        {/* Opponent Area */}
        <div className="bg-gradient-to-b from-[#2d1b4e] to-[#1a0f2e] p-3 border-b border-[#4a3060]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center border-2 border-red-400">
                <span className="text-lg">{isAiGame ? ai.avatar : '👤'}</span>
              </div>
              <div>
                <div className="text-[#f0e6ff] text-sm font-bold">{isAiGame ? ai.name : 'Opponent'}</div>
                <div className="flex gap-1">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Heart key={i} className={`w-4 h-4 ${i < displayOpponentHealth ? 'text-red-500 fill-red-500' : 'text-[#4a3060]'}`} />
                  ))}
                </div>
              </div>
            </div>
            {/* AI mana */}
            {isAiGame && (
              <div className="w-20 h-3 bg-[#0d0618] rounded-full overflow-hidden border border-[#4a3060]">
                <div className="h-full bg-gradient-to-r from-[#00bfff] to-[#0080ff]" style={{ width: `${(ai.mana / MAX_MANA) * 100}%` }} />
              </div>
            )}
          </div>

          {/* AI hand */}
          <div className="flex justify-center gap-1 mt-2">
            {isAiGame ? ai.hand.map((_, i) => (
              <div key={i} className="w-8 h-10 rounded bg-gradient-to-br from-[#4a3060] to-[#2d1b4e] border border-[#6a5090]" />
            )) : Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="w-8 h-10 rounded bg-gradient-to-br from-[#4a3060] to-[#2d1b4e] border border-[#6a5090]" />
            ))}
          </div>

          {/* AI action text */}
          {aiAction && (
            <div className="text-center mt-1">
              <span className="text-[#ffd700] text-xs font-bold animate-pulse">{aiAction}</span>
            </div>
          )}
        </div>

        {/* Play Field */}
        <div className="flex-1 flex items-center justify-center relative">
          <PlayField />
        </div>

        {/* Player Area */}
        <div className="bg-gradient-to-t from-[#1a0f2e] to-[#2d1b4e] p-3 border-t border-[#4a3060]">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#ffd700] to-[#ff8c00] flex items-center justify-center">
                <span className="text-xs font-bold text-[#1a0f2e]">{user.name?.[0]}</span>
              </div>
              <div className="flex gap-0.5">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Heart key={i} className={`w-4 h-4 ${i < displayPlayerHealth ? 'text-red-500 fill-red-500' : 'text-[#4a3060]'}`} />
                ))}
              </div>
            </div>
            <span className="text-[#a080c0] text-xs">Turn {turnCount}</span>
          </div>

          {/* Hand */}
          <div className="flex justify-center gap-2 mb-2">
            {hand.map((card) => (
              <DraggableCard
                key={card.id}
                card={card}
                disabled={currentTurn !== 'player' || playerMana < card.mana || showQuestion}
              />
            ))}
          </div>

          {/* Mana Bar */}
          <div className="relative h-6 bg-[#0d0618] rounded-full overflow-hidden border border-[#4a3060]">
            <div className="h-full bg-gradient-to-r from-[#00bfff] to-[#0080ff] transition-all duration-300" style={{ width: `${(playerMana / MAX_MANA) * 100}%` }} />
            <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white drop-shadow">
              {playerMana} / {MAX_MANA}
            </span>
          </div>
        </div>

        {/* Question Modal */}
        {showQuestion && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <div className="bg-gradient-to-b from-[#2d1b4e] to-[#1a0f2e] rounded-2xl border-2 border-[#ffd700] p-5 w-full max-w-md max-h-[80vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[#ffd700] font-bold text-lg">🧠 Answer the Question!</h2>
              </div>

              {loadingQuestion ? (
                <div className="flex flex-col items-center py-8">
                  <div className="w-8 h-8 border-2 border-[#ffd700] border-t-transparent rounded-full animate-spin" />
                  <p className="text-[#a080c0] mt-3 text-sm">Generating question...</p>
                </div>
              ) : currentTask ? (
                <div>
                  <div className="bg-[#0d0618] rounded-xl p-4 mb-4 border border-[#4a3060]">
                    <h4 className="text-[#00bfff] font-bold text-sm mb-2">{currentTask.task_type}</h4>
                    <p className="text-[#f0e6ff] text-sm">{currentTask.instruction}</p>
                  </div>

                  {currentTask.options ? (
                    <div className="grid grid-cols-2 gap-2 mb-4">
                      {currentTask.options.map((opt) => (
                        <button key={opt} onClick={() => setSelectedOption(opt)}
                          className={`p-3 rounded-xl border-2 text-sm font-bold transition-all ${
                            selectedOption === opt
                              ? 'bg-[#ffd700] text-[#1a0f2e] border-[#ffd700]'
                              : 'bg-[#2d1b4e] text-[#f0e6ff] border-[#4a3060] hover:border-[#ffd700]/50'
                          }`}>
                          {opt}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <textarea value={inputAnswer} onChange={(e) => setInputAnswer(e.target.value)}
                      placeholder="Enter your answer..."
                      className="w-full bg-[#0d0618] border border-[#4a3060] rounded-xl p-3 text-[#f0e6ff] text-sm mb-4 focus:outline-none focus:border-[#ffd700] resize-none h-20" />
                  )}

                  <button onClick={checkAnswer}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-[#ffd700] to-[#ff8c00] text-[#1a0f2e] font-bold hover:shadow-[0_0_20px_rgba(255,215,0,0.4)] transition-all">
                    Submit Answer
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        )}

        {/* Game Over Modal */}
        {showGameOver && (
          <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4">
            <div className="bg-gradient-to-b from-[#2d1b4e] to-[#1a0f2e] rounded-2xl border-2 border-[#ffd700] p-6 w-full max-w-sm text-center">
              <h2 className={`text-3xl font-bold mb-4 ${gameResult === 'win' ? 'text-[#44ff44]' : 'text-[#ff4444]'}`}>
                {gameResult === 'win' ? '🏆 Victory!' : '💀 Defeat!'}
              </h2>
              <div className="space-y-2 mb-6">
                <div className="flex items-center justify-center gap-2">
                  <Trophy className="w-5 h-5 text-[#ffd700]" />
                  <span className={`font-bold ${gameResult === 'win' ? 'text-[#44ff44]' : 'text-[#ff4444]'}`}>
                    {gameResult === 'win' ? '+30' : '-25'}
                  </span>
                </div>
                <div className="flex items-center justify-center gap-2">
                  <CircleDollarSign className="w-5 h-5 text-yellow-400" />
                  <span className="text-[#44ff44] font-bold">{gameResult === 'win' ? '+100' : '+50'}</span>
                </div>
              </div>
              <button onClick={handleGameOver}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#ffd700] to-[#ff8c00] text-[#1a0f2e] font-bold">
                Continue
              </button>
            </div>
          </div>
        )}

        {/* Notification */}
        {notification && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50">
            <div className={`px-4 py-3 rounded-xl border-2 flex items-center gap-2 shadow-lg ${
              notification.type === 'success' ? 'bg-[#1a3a1a] border-[#44ff44] text-[#44ff44]' :
              notification.type === 'error' ? 'bg-[#3a1a1a] border-[#ff4444] text-[#ff4444]' :
              'bg-[#1a1a3a] border-[#00bfff] text-[#00bfff]'
            }`}>
              {notification.type === 'success' ? <CheckCircle className="w-4 h-4" /> : notification.type === 'error' ? <XCircle className="w-4 h-4" /> : <Droplets className="w-4 h-4" />}
              <div>
                <div className="font-bold text-sm">{notification.title}</div>
                <div className="text-xs opacity-80">{notification.message}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DndContext>
  );
}
