import { useState } from 'react';
import { BookOpen, Brain, AlertTriangle, Swords, Sparkles, ChevronLeft, ChevronRight, X, CircleDollarSign } from 'lucide-react';
import { useGuestAuth } from '../hooks/useGuestAuth';
import { useAction, useMutation, useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import type { GameTask } from '../types/game';

const taskTypes = [
  { id: 'Vocabulary', label: 'Vocabulary', icon: BookOpen, color: 'from-blue-600 to-blue-800' },
  { id: 'Grammar', label: 'Grammar', icon: Brain, color: 'from-purple-600 to-purple-800' },
  { id: 'Daily Mistakes', label: 'Daily Mistakes', icon: AlertTriangle, color: 'from-red-600 to-red-800' },
  { id: 'Battle Mistakes', label: 'Battle Mistakes', icon: Swords, color: 'from-orange-600 to-orange-800' },
  { id: 'General', label: 'General', icon: Sparkles, color: 'from-green-600 to-green-800' },
];

const MAX_TASKS = 10;
const COINS_PER_CORRECT = 5;

export default function DailyQuestsPage() {
  const { user, userId, isReady } = useGuestAuth();
  const generateTasks = useAction(api.openrouter.generateDailyTasks);
  const updateUserStats = useMutation(api.users.updateUserStats);

  const [modalOpen, setModalOpen] = useState(false);
  const [currentType, setCurrentType] = useState('');
  const getBankTasks = useQuery(api.questionBank.getDailyTasks,
    modalOpen && currentType ? { taskType: currentType, playerLevel: user?.level || 'A1', count: 3 } : 'skip'
  );
  const [tasks, setTasks] = useState<GameTask[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<{ answer: string | null; isCorrect: boolean | null }[]>([]);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [totalCorrect, setTotalCorrect] = useState(0);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const [notification, setNotification] = useState<string | null>(null);

  const openModal = async (type: string) => {
    setCurrentType(type);
    setModalOpen(true);
    setCurrentIndex(0);
    setTasks([]);
    setAnswers([]);
    setTotalCorrect(0);
    setCoinsEarned(0);
    setShowResults(false);
    await loadTasks(type);
  };

  const loadTasks = async (type: string) => {
    if (!user) return;
    setLoading(true);
    try {
      // Try question bank first
      const bankTasks = getBankTasks;
      if (bankTasks && bankTasks.length > 0) {
        setTasks((prev) => [...prev, ...bankTasks.slice(0, MAX_TASKS - prev.length)]);
        setAnswers((prev) => [...prev, ...new Array(bankTasks.length).fill(null).map(() => ({ answer: null, isCorrect: null as boolean | null }))]);
      } else {
        // Fall back to AI
        const newTasks = await generateTasks({
          taskType: type,
          playerLevel: user.level || 'A1',
          mistakeMemory: user.mistakeMemory || [],
          topics: user.topics || [],
          count: 3,
        });
        setTasks((prev) => [...prev, ...newTasks.slice(0, MAX_TASKS - prev.length)]);
        setAnswers((prev) => [...prev, ...new Array(newTasks.length).fill(null).map(() => ({ answer: null, isCorrect: null as boolean | null }))]);
      }
    } catch (err) {
      // Fallback tasks
      const fallback: GameTask[] = [
        { id: 1, task_type: 'Multiple Choice', instruction: "What is 'сестра' in English?", options: ['brother', 'aunt', 'sister', 'cousin'], correct_answer: 'sister' },
        { id: 2, task_type: 'Correction', instruction: "Correct: They is happy.", correct_answer: 'They are happy' },
        { id: 3, task_type: 'Fill in the Blank', instruction: "I ___ (get up) at 7 AM.", correct_answer: 'get up' },
      ];
      setTasks((prev) => [...prev, ...fallback.slice(0, MAX_TASKS - prev.length)]);
      setAnswers((prev) => [...prev, ...new Array(fallback.length).fill(null).map(() => ({ answer: null, isCorrect: null }))]);
    } finally {
      setLoading(false);
    }
  };

  const currentTask = tasks[currentIndex];
  const currentAnswer = answers[currentIndex];
  const isAnswered = currentAnswer?.isCorrect !== null;

  const handleSelectOption = (opt: string) => {
    if (isAnswered) return;
    const newAnswers = [...answers];
    newAnswers[currentIndex] = { ...newAnswers[currentIndex], answer: opt };
    setAnswers(newAnswers);
    if (currentType === 'Vocabulary') {
      checkAnswer(opt);
    }
  };

  const checkAnswer = (forcedAnswer?: string) => {
    if (!currentTask) return;
    const ans = forcedAnswer || answers[currentIndex]?.answer;
    if (!ans) {
      setNotification('Select or enter an answer!');
      setTimeout(() => setNotification(null), 1500);
      return;
    }

    const correct = isAnswerCorrect(currentTask.correct_answer, ans);
    const newAnswers = [...answers];
    newAnswers[currentIndex] = { answer: ans, isCorrect: correct };
    setAnswers(newAnswers);

    if (correct) {
      setTotalCorrect((c) => c + 1);
      setCoinsEarned((c) => c + COINS_PER_CORRECT);
    }
  };

  const navigate = (dir: number) => {
    if (dir === 1 && currentIndex === tasks.length - 1 && tasks.length < MAX_TASKS) {
      setCurrentIndex(0);
      loadTasks(currentType);
      return;
    }
    const ni = currentIndex + dir;
    if (ni >= 0 && ni < tasks.length) {
      setCurrentIndex(ni);
    } else if (ni >= tasks.length) {
      setShowResults(true);
    }
  };

  const closeModal = () => {
    setModalOpen(false);
    setTasks([]);
    setAnswers([]);
  };

  const finishAndSave = async () => {
    if (userId) {
      await updateUserStats({
        userId,
        coins: (user?.coins || 0) + coinsEarned,
      });
    }
    closeModal();
  };

  function isAnswerCorrect(correct: string, user: string): boolean {
    const cleanCorrect = String(correct).toLowerCase().trim().replace(/[.?,!]/g, '');
    const cleanUser = String(user).toLowerCase().trim().replace(/[.?,!]/g, '');
    return cleanCorrect.split(/[,/]/).map((s) => s.trim()).includes(cleanUser);
  }

  if (!isReady || !user) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-[#ffd700] text-xl animate-pulse">Loading...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full p-4">
      <div className="text-center mb-4">
        <h1 className="text-2xl font-bold text-[#ffd700]">Daily Quests</h1>
        <p className="text-[#a080c0] text-sm">Practice and earn coins!</p>
        <div className="flex items-center justify-center gap-2 mt-2">
          <CircleDollarSign className="w-4 h-4 text-yellow-400" />
          <span className="text-[#f0e6ff] font-bold">{user.coins || 0}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 flex-1 overflow-y-auto">
        {taskTypes.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => openModal(t.id)}
              className={`flex items-center gap-4 p-4 rounded-xl bg-gradient-to-r ${t.color} border border-[#4a3060] hover:scale-[1.02] transition-transform`}
            >
              <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
                <Icon className="w-6 h-6 text-white" />
              </div>
              <div className="text-left">
                <div className="text-white font-bold">{t.label}</div>
                <div className="text-white/70 text-xs">AI-generated tasks</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Task Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-b from-[#2d1b4e] to-[#1a0f2e] rounded-2xl border-2 border-[#ffd700] p-5 w-full max-w-md max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-[#ffd700] font-bold text-lg">🧠 {currentType}</h2>
                <p className="text-[#a080c0] text-xs">Level: {user.level}</p>
              </div>
              <button onClick={closeModal} className="text-[#a080c0] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {showResults ? (
              <div className="text-center py-4">
                <h3 className="text-xl font-bold text-[#ffd700] mb-4">Results</h3>
                <div className="text-3xl font-bold text-[#44ff44] mb-1">{totalCorrect}</div>
                <div className="text-[#a080c0] text-sm mb-4">correct answers</div>
                <div className="flex items-center justify-center gap-2 mb-6">
                  <CircleDollarSign className="w-5 h-5 text-yellow-400" />
                  <span className="text-[#ffd700] font-bold text-lg">+{coinsEarned}</span>
                </div>
                <button
                  onClick={finishAndSave}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-[#ffd700] to-[#ff8c00] text-[#1a0f2e] font-bold"
                >
                  Claim Rewards
                </button>
              </div>
            ) : loading && tasks.length === 0 ? (
              <div className="flex flex-col items-center py-8">
                <div className="w-8 h-8 border-2 border-[#ffd700] border-t-transparent rounded-full animate-spin" />
                <p className="text-[#a080c0] mt-3 text-sm">Generating tasks...</p>
              </div>
            ) : currentTask ? (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[#a080c0] text-xs">
                    Task {currentIndex + 1}/{tasks.length}
                  </span>
                  <span className="text-[#a080c0] text-xs">Limit: {MAX_TASKS}</span>
                </div>

                <div className="bg-[#0d0618] rounded-xl p-4 mb-4 border border-[#4a3060]">
                  <h4 className="text-[#00bfff] font-bold text-sm mb-2">{currentTask.task_type}</h4>
                  <p className="text-[#f0e6ff] text-sm">{currentTask.instruction}</p>
                </div>

                {currentTask.task_type === 'Multiple Choice' && currentTask.options ? (
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    {currentTask.options.map((opt) => {
                      let classes = 'p-3 rounded-xl border-2 text-sm font-bold transition-all ';
                      if (isAnswered) {
                        if (isAnswerCorrect(currentTask.correct_answer, opt)) {
                          classes += 'bg-[#44ff44]/20 border-[#44ff44] text-[#44ff44]';
                        } else if (currentAnswer?.answer === opt) {
                          classes += 'bg-[#ff4444]/20 border-[#ff4444] text-[#ff4444]';
                        } else {
                          classes += 'bg-[#2d1b4e] border-[#4a3060] text-[#a080c0] opacity-50';
                        }
                      } else {
                        classes += currentAnswer?.answer === opt
                          ? 'bg-[#ffd700] text-[#1a0f2e] border-[#ffd700]'
                          : 'bg-[#2d1b4e] text-[#f0e6ff] border-[#4a3060] hover:border-[#ffd700]/50';
                      }
                      return (
                        <button key={opt} onClick={() => handleSelectOption(opt)} disabled={isAnswered} className={classes}>
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mb-4">
                    <input
                      type="text"
                      value={answers[currentIndex]?.answer || ''}
                      onChange={(e) => {
                        if (isAnswered) return;
                        const na = [...answers];
                        na[currentIndex] = { ...na[currentIndex], answer: e.target.value };
                        setAnswers(na);
                      }}
                      disabled={isAnswered}
                      placeholder={currentTask.task_type === 'Correction' ? 'Enter corrected sentence...' : 'Enter missing word...'}
                      className="w-full bg-[#0d0618] border border-[#4a3060] rounded-xl p-3 text-[#f0e6ff] text-sm focus:outline-none focus:border-[#ffd700] disabled:opacity-50"
                    />
                  </div>
                )}

                {/* Navigation buttons */}
                <div className="flex gap-2">
                  {currentIndex > 0 && (
                    <button onClick={() => navigate(-1)} className="px-4 py-2 rounded-xl bg-[#2d1b4e] border border-[#4a3060] text-[#f0e6ff] hover:bg-[#3d2b5e]">
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  )}

                  {!isAnswered && currentType !== 'Vocabulary' && (
                    <button
                      onClick={() => checkAnswer()}
                      className="flex-1 py-2 rounded-xl bg-gradient-to-r from-[#ffd700] to-[#ff8c00] text-[#1a0f2e] font-bold"
                    >
                      Check
                    </button>
                  )}

                  {isAnswered && (
                    <button
                      onClick={() => navigate(1)}
                      className="flex-1 py-2 rounded-xl bg-gradient-to-r from-[#ffd700] to-[#ff8c00] text-[#1a0f2e] font-bold flex items-center justify-center gap-1"
                    >
                      Next <ChevronRight className="w-4 h-4" />
                    </button>
                  )}

                  <button onClick={() => setShowResults(true)} className="px-4 py-2 rounded-xl bg-[#2d1b4e] border border-[#4a3060] text-[#a080c0] hover:text-white text-xs">
                    End
                  </button>
                </div>
              </div>
            ) : null}

            {notification && (
              <div className="mt-3 text-center text-[#ff4444] text-sm font-bold">{notification}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
