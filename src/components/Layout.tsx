import { Link, useLocation } from 'react-router-dom';
import { Swords, BookOpen, Home, MessageCircle, Trophy } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { path: '/daily-quests', label: 'DAILY QUESTS', icon: BookOpen },
  { path: '/decks', label: 'DECKS', icon: Swords },
  { path: '/', label: 'HOME', icon: Home, isHome: true },
  { path: '/community', label: 'COMMUNITY', icon: MessageCircle },
  { path: '/leaderboard', label: 'LEADERBOARD', icon: Trophy },
];

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="flex flex-col h-screen w-screen bg-[#0d0618] overflow-hidden">
      {/* Main content area */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden relative">
        {children}
      </main>

      {/* Bottom Navigation - FIGHTON style */}
      <nav className="h-20 bg-gradient-to-t from-[#1a0f2e] via-[#1a0f2e] to-[#2d1b4e] border-t-2 border-[#4a3060] flex items-center justify-around px-2 shrink-0 z-50">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;

          if (item.isHome) {
            return (
              <Link
                key={item.path}
                to={item.path}
                className="relative -top-4 flex flex-col items-center justify-center"
              >
                <div
                  className={`w-16 h-16 rounded-full flex items-center justify-center border-4 transition-all duration-200 ${
                    isActive
                      ? 'bg-[#ffd700] border-[#ffed4a] shadow-[0_0_20px_rgba(255,215,0,0.5)] scale-110'
                      : 'bg-[#2d1b4e] border-[#4a3060] hover:bg-[#3d2b5e]'
                  }`}
                >
                  <Icon className={`w-8 h-8 ${isActive ? 'text-[#1a0f2e]' : 'text-[#ffd700]'}`} />
                </div>
                <span className={`text-[10px] font-bold mt-1 ${isActive ? 'text-[#ffd700]' : 'text-[#a080c0]'}`}>
                  {item.label}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.path}
              to={item.path}
              className="flex flex-col items-center justify-center gap-1 px-2 py-1 rounded-lg transition-all duration-200"
            >
              <div
                className={`p-2 rounded-lg transition-all ${
                  isActive
                    ? 'bg-[#ffd700]/20 shadow-[0_0_10px_rgba(255,215,0,0.3)]'
                    : 'hover:bg-[#ffffff10]'
                }`}
              >
                <Icon className={`w-6 h-6 ${isActive ? 'text-[#ffd700]' : 'text-[#a080c0]'}`} />
              </div>
              <span className={`text-[9px] font-bold tracking-wide ${isActive ? 'text-[#ffd700]' : 'text-[#a080c0]'}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
