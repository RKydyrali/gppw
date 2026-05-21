import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useMutation } from 'convex/react';
import { api } from '../convex/_generated/api';
import Layout from './components/Layout'
import MainPage from './pages/MainPage'
import BattlePage from './pages/BattlePage'
import DailyQuestsPage from './pages/DailyQuestsPage'
import DecksPage from './pages/DecksPage'
import LeaderboardPage from './pages/LeaderboardPage'
import CommunityPage from './pages/CommunityPage'

function App() {
  const seedCards = useMutation(api.cards.seed);

  useEffect(() => {
    // Seed default cards on first load
    seedCards({}).catch(() => {});
  }, [seedCards]);

  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<MainPage />} />
          <Route path="/battle" element={<BattlePage />} />
          <Route path="/daily-quests" element={<DailyQuestsPage />} />
          <Route path="/decks" element={<DecksPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/community" element={<CommunityPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App
