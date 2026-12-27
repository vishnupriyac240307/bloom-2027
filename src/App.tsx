import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, X } from 'lucide-react';
import { PlannerProvider, usePlanner } from './context/PlannerContext';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { ToastHost } from './components/layout/ToastHost';
import { TodayPage } from './pages/TodayPage';
import { CalendarPage } from './pages/CalendarPage';
import { HealthPage } from './pages/HealthPage';
import { GoalsPage } from './pages/GoalsPage';
import { FinancesPage } from './pages/FinancesPage';
import { ContentPage } from './pages/ContentPage';
import { VisionBoardPage } from './pages/VisionBoardPage';
import { YearInDotsPage } from './pages/YearInDotsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AchievementsPage } from './pages/AchievementsPage';
import { MonthlyResetPage } from './pages/MonthlyResetPage';
import { SettingsPage } from './pages/SettingsPage';

const PlannerShell: React.FC = () => {
  const { activePage, levelUpBanner, dismissLevelUpBanner } = usePlanner();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderPage = () => {
    switch (activePage) {
      case 'today':
        return <TodayPage />;
      case 'calendar':
        return <CalendarPage />;
      case 'health':
        return <HealthPage />;
      case 'goals':
        return <GoalsPage />;
      case 'finances':
        return <FinancesPage />;
      case 'content':
        return <ContentPage />;
      case 'vision':
        return <VisionBoardPage />;
      case 'dots':
        return <YearInDotsPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'achievements':
        return <AchievementsPage />;
      case 'reset':
        return <MonthlyResetPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <TodayPage />;
    }
  };

  return (
    <div className="relative min-h-screen">
      {/* Subtle Ambient Floating Pastel Bokeh Orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="animate-float-slow absolute -left-24 top-10 h-72 w-72 rounded-full blur-3xl"
          style={{ background: 'var(--orb-1)' }}
        />
        <div
          className="animate-float-slow absolute right-8 top-40 h-64 w-64 rounded-full blur-3xl"
          style={{ background: 'var(--orb-2)', animationDelay: '2.5s' }}
        />
        <div
          className="animate-float-slow absolute bottom-8 left-1/3 h-72 w-72 rounded-full blur-3xl"
          style={{ background: 'var(--orb-3)', animationDelay: '4s' }}
        />
      </div>

      {/* Celebratory Level-Up Banner */}
      <AnimatePresence>
        {levelUpBanner && (
          <motion.div
            initial={{ opacity: 0, y: -40, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.95 }}
            className="glass-strong badge-unlocked-glow fixed left-1/2 top-5 z-[70] flex -translate-x-1/2 items-center gap-3 rounded-full border-2 border-white px-5 py-3 shadow-xl"
          >
            <span
              className="flex h-9 w-9 items-center justify-center rounded-full text-white"
              style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-2))' }}
            >
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="pr-2">
              <p className="font-display text-sm font-semibold text-[var(--ink)]">
                Level Up! Level {levelUpBanner.level}
              </p>
              <p className="text-[11px] font-medium text-[var(--accent-strong)]">
                You reached {levelUpBanner.title}
              </p>
            </div>
            <button
              type="button"
              onClick={dismissLevelUpBanner}
              aria-label="Close level up notification"
              className="rounded-full p-1 text-[var(--ink-muted)] hover:bg-white hover:text-[var(--ink)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10 mx-auto flex max-w-[1520px] gap-5 p-3 sm:p-4 lg:p-5">
        <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />

        <main className="min-w-0 flex-1 pb-10">
          <TopBar onOpenMobile={() => setMobileMenuOpen(true)} />
          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <ToastHost />
    </div>
  );
};

export function App() {
  return (
    <PlannerProvider>
      <PlannerShell />
    </PlannerProvider>
  );
}

export default App;
