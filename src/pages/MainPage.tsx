import { useNavigate } from 'react-router-dom';
import { Settings, MessageSquare, Swords, Flame, CircleDollarSign, Gem, Trophy } from 'lucide-react';
import { useGuestAuth } from '../hooks/useGuestAuth';

const arenaRequirements = [
  { id: 6, trophies: 3000, name: 'Трон Совершенства', selector: 'arena-6' },
  { id: 5, trophies: 2500, name: 'Башня Профессионализма', selector: 'arena-5' },
  { id: 4, trophies: 2000, name: 'Зал Академических Споров', selector: 'arena-4' },
  { id: 3, trophies: 1500, name: 'Перекресток Мнений', selector: 'arena-3' },
  { id: 2, trophies: 1000, name: 'Гавань Городской Жизни', selector: 'arena-2' },
  { id: 1, trophies: 0, name: 'Пески Основания', selector: 'arena-1' },
];

const arenaColors = [
  'from-amber-700 to-amber-900',
  'from-red-700 to-red-900',
  'from-purple-700 to-purple-900',
  'from-blue-700 to-blue-900',
  'from-emerald-700 to-emerald-900',
  'from-stone-600 to-stone-800',
];

export default function MainPage() {
  const navigate = useNavigate();
  const { user, isReady } = useGuestAuth();

  if (!isReady || !user) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-[#ffd700] text-xl animate-pulse">Loading...</div>
      </div>
    );
  }

  const playerTrophies = user.trophies || 0;
  const activeArena = arenaRequirements.find((a) => playerTrophies >= a.trophies) || arenaRequirements[5];

  const xpPercent = Math.min(100, ((user.xp || 0) % 100));

  return (
    <div className="flex flex-col h-full relative">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-5 pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle at 25% 25%, #ffd700 1px, transparent 1px),
                           radial-gradient(circle at 75% 75%, #ffd700 1px, transparent 1px)`,
          backgroundSize: '40px 40px'
        }}
      />

      {/* Profile Panel */}
      <div className="relative z-10 bg-gradient-to-b from-[#1a0f2e] to-[#0d0618] p-4 border-b border-[#4a3060]">
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#ffd700] to-[#ff8c00] flex items-center justify-center border-2 border-[#ffd700] shadow-lg">
            <span className="text-2xl font-bold text-[#1a0f2e]">{user.name?.[0]?.toUpperCase() || '?'}</span>
          </div>

          {/* Profile Info */}
          <div className="flex-1 min-w-0">
            <div className="text-[#f0e6ff] font-bold text-sm truncate">{user.name}</div>
            <div className="mt-1 h-2 bg-[#2d1b4e] rounded-full overflow-hidden border border-[#4a3060]">
              <div
                className="h-full bg-gradient-to-r from-[#ffd700] to-[#ff8c00] transition-all duration-500"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
            <div className="text-[10px] text-[#a080c0] mt-0.5">Next level</div>
          </div>

          {/* Trophies */}
          <div className="flex items-center gap-1 bg-[#2d1b4e] px-3 py-1.5 rounded-full border border-[#4a3060]">
            <Trophy className="w-4 h-4 text-[#ffd700]" />
            <span className="text-[#ffd700] font-bold text-sm">{playerTrophies}</span>
          </div>
        </div>

        {/* Currency Bar */}
        <div className="flex items-center justify-center gap-4 mt-3">
          <div className="flex items-center gap-1">
            <Flame className="w-4 h-4 text-orange-500" />
            <span className="text-[#f0e6ff] text-xs font-bold">{user.streak || 0}</span>
          </div>
          <div className="flex items-center gap-1">
            <CircleDollarSign className="w-4 h-4 text-yellow-400" />
            <span className="text-[#f0e6ff] text-xs font-bold">{user.coins || 0}</span>
          </div>
          <div className="flex items-center gap-1">
            <Gem className="w-4 h-4 text-cyan-400" />
            <span className="text-[#f0e6ff] text-xs font-bold">{user.diamonds || 0}</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="relative z-10 flex items-center justify-between px-4 py-2">
        <button className="p-2 rounded-lg bg-[#2d1b4e] border border-[#4a3060] hover:bg-[#3d2b5e] transition-colors">
          <Settings className="w-5 h-5 text-[#a080c0]" />
        </button>

        {/* Battle Button - Center */}
        <button
          onClick={() => navigate('/battle')}
          className="relative group"
        >
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#ff4444] to-[#cc0000] flex items-center justify-center border-4 border-[#ffd700] shadow-[0_0_30px_rgba(255,68,68,0.5)] animate-pulse-glow group-hover:scale-110 transition-transform">
            <Swords className="w-10 h-10 text-white" />
          </div>
          <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[10px] font-bold text-[#ffd700] whitespace-nowrap">
            BATTLE!
          </div>
        </button>

        <button
          onClick={() => navigate('/community')}
          className="p-2 rounded-lg bg-[#2d1b4e] border border-[#4a3060] hover:bg-[#3d2b5e] transition-colors"
        >
          <MessageSquare className="w-5 h-5 text-[#a080c0]" />
        </button>
      </div>

      {/* Active Arena */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 pb-4 relative z-10">
        <div className="text-[#a080c0] text-xs mb-2 font-bold tracking-wider">CURRENT ARENA</div>

        <div
          className={`w-full max-w-sm aspect-[4/3] rounded-2xl bg-gradient-to-br ${arenaColors[activeArena.id - 1]} border-4 border-[#ffd700] shadow-[0_0_40px_rgba(255,215,0,0.2)] flex flex-col items-center justify-center relative overflow-hidden`}
        >
          {/* Decorative elements */}
          <div className="absolute top-2 right-2 w-8 h-8 rounded-full bg-[#ffd700]/20" />
          <div className="absolute bottom-4 left-4 w-4 h-4 rounded-full bg-white/10" />
          <div className="absolute top-1/3 left-2 w-12 h-1 bg-white/10 rotate-45" />

          <div className="text-6xl mb-2">⚔️</div>
          <div className="text-[#ffd700] font-bold text-lg text-center px-4">{activeArena.name}</div>
          <div className="text-white/70 text-xs mt-1">Arena {activeArena.id}</div>

          {activeArena.id > 1 && (
            <div className="absolute bottom-2 right-2 text-[10px] text-white/50">
              Next: {arenaRequirements[activeArena.id - 2]?.trophies}🏆
            </div>
          )}
        </div>

        {/* Arena progression bar */}
        <div className="w-full max-w-sm mt-4">
          <div className="flex justify-between text-[10px] text-[#a080c0] mb-1">
            <span>Arena Progress</span>
            <span>{playerTrophies} / {arenaRequirements.find(a => a.id === activeArena.id - 1)?.trophies || 'MAX'} 🏆</span>
          </div>
          <div className="h-2 bg-[#2d1b4e] rounded-full overflow-hidden border border-[#4a3060]">
            <div
              className="h-full bg-gradient-to-r from-[#ffd700] to-[#ff8c00] transition-all"
              style={{ width: `${Math.min(100, (playerTrophies / (arenaRequirements.find(a => a.id === activeArena.id - 1)?.trophies || playerTrophies + 100)) * 100)}%` }}
            />
          </div>
        </div>

        {/* Locked arenas preview */}
        <div className="flex gap-2 mt-4">
          {arenaRequirements.filter(a => a.id > activeArena.id).slice(0, 3).map((arena) => (
            <div
              key={arena.id}
              className="w-10 h-10 rounded-lg bg-[#2d1b4e] border border-[#4a3060] flex items-center justify-center opacity-50"
            >
              <span className="text-xs">🔒</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
