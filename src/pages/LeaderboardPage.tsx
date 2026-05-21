import { useState } from 'react';
import { Trophy, Flame, School, Globe, MapPin } from 'lucide-react';
import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { useGuestAuth } from '../hooks/useGuestAuth';

const tabs = [
  { id: 'school', label: 'School', icon: School },
  { id: 'regional', label: 'Regional', icon: MapPin },
  { id: 'international', label: 'World', icon: Globe },
];

const types = [
  { id: 'trophies', label: 'Trophies', icon: Trophy },
  { id: 'streak', label: 'Streak', icon: Flame },
];

export default function LeaderboardPage() {
  const { user } = useGuestAuth();
  const [activeTab, setActiveTab] = useState('school');
  const [activeType, setActiveType] = useState('trophies');

  const leaderboard = useQuery(api.leaderboard.getLeaderboard, { region: activeTab, type: activeType });

  const currentUserEntry = leaderboard?.find((e: any) => e.userId === user?._id);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="bg-gradient-to-b from-[#1a0f2e] to-[#0d0618] p-4 border-b border-[#4a3060]">
        <h1 className="text-2xl font-bold text-[#ffd700] text-center">Leaderboard</h1>

        {/* Tabs */}
        <div className="flex justify-center gap-2 mt-3">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                  activeTab === t.id
                    ? 'bg-[#ffd700] text-[#1a0f2e]'
                    : 'bg-[#2d1b4e] text-[#a080c0] border border-[#4a3060]'
                }`}
              >
                <Icon className="w-3 h-3" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Type Toggle */}
        <div className="flex justify-center gap-2 mt-2">
          {types.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setActiveType(t.id)}
                className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  activeType === t.id
                    ? 'bg-[#ffd700]/20 text-[#ffd700] border border-[#ffd700]'
                    : 'bg-[#2d1b4e] text-[#a080c0] border border-[#4a3060]'
                }`}
              >
                <Icon className="w-3 h-3" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-4">
        {leaderboard?.length === 0 ? (
          <div className="text-center text-[#a080c0] py-8">No entries yet. Be the first!</div>
        ) : (
          <div className="space-y-2">
            {leaderboard?.map((entry: any, index: number) => {
              const isTop3 = index < 3;
              const rankColors = ['text-[#ffd700]', 'text-[#c0c0c0]', 'text-[#cd7f32]'];
              return (
                <div
                  key={entry._id}
                  className={`flex items-center gap-3 p-3 rounded-xl border ${
                    entry.userId === user?._id
                      ? 'bg-[#ffd700]/10 border-[#ffd700]/50'
                      : 'bg-[#1a0f2e] border-[#4a3060]'
                  }`}
                >
                  <div className={`w-8 text-center font-bold text-lg ${isTop3 ? rankColors[index] : 'text-[#a080c0]'}`}>
                    {index + 1}
                  </div>
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#ffd700] to-[#ff8c00] flex items-center justify-center text-xs font-bold text-[#1a0f2e]">
                    {entry.name?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[#f0e6ff] text-sm font-bold truncate">{entry.name}</div>
                  </div>
                  <div className="flex items-center gap-1">
                    {activeType === 'trophies' ? (
                      <Trophy className="w-4 h-4 text-[#ffd700]" />
                    ) : (
                      <Flame className="w-4 h-4 text-orange-500" />
                    )}
                    <span className="text-[#ffd700] font-bold text-sm">{activeType === 'trophies' ? entry.trophies : entry.streak}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Current Player Sticky Footer */}
      {currentUserEntry && (
        <div className="bg-gradient-to-t from-[#1a0f2e] to-[#2d1b4e] p-3 border-t border-[#4a3060]">
          <div className="flex items-center gap-3">
            <div className="text-[#ffd700] font-bold text-sm">YOU</div>
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#ffd700] to-[#ff8c00] flex items-center justify-center text-xs font-bold text-[#1a0f2e]">
              {user?.name?.[0]?.toUpperCase() || '?'}
            </div>
            <div className="flex-1 text-[#f0e6ff] text-sm font-bold truncate">{user?.name}</div>
            <div className="flex items-center gap-1">
              {activeType === 'trophies' ? (
                <Trophy className="w-4 h-4 text-[#ffd700]" />
              ) : (
                <Flame className="w-4 h-4 text-orange-500" />
              )}
              <span className="text-[#ffd700] font-bold text-sm">
                {activeType === 'trophies' ? currentUserEntry.trophies : currentUserEntry.streak}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
