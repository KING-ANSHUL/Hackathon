import React, { useState, useEffect } from 'react';
import { PILLProvider } from './src/pill/store/PILLProvider';
import { PDSDiagnostic } from './src/components/pill/PDSDiagnostic';
import { TodayHome } from './src/components/pill/TodayHome';
import { MissionRunner } from './src/components/pill/MissionRunner';
import { MissionWin } from './src/components/pill/MissionWin';
import PlayingIsland from './components/PlayingIsland';
import { GlobalNavBot } from './components/GlobalNavBot';

import { Onboarding } from './src/components/pill/Onboarding';
import { Dashboard } from './src/components/pill/Dashboard';
import { usePILL } from './src/pill/store/PILLProvider';
import { GamingZone } from './components/GamingZone';

type AppRoute = 'ONBOARDING' | 'DIAGNOSTIC' | 'TODAY_HOME' | 'MISSION_RUNNER' | 'MISSION_WIN' | 'FREE_PLAY' | 'DASHBOARD' | 'ARCADE';

export const AppContent: React.FC = () => {
  const { profile } = usePILL();
  const [route, setRoute] = useState<AppRoute | null>(null);

  useEffect(() => {
    if (route === null) {
      if (profile) {
        setRoute('TODAY_HOME');
      } else {
        setRoute('ONBOARDING');
      }
    }
  }, [profile, route]);

  if (route === null) return null;

  const renderCurrentRoute = () => {
    switch (route) {
      case 'ONBOARDING':
        return <Onboarding onComplete={() => setRoute('DIAGNOSTIC')} />;
      case 'DIAGNOSTIC':
        return <PDSDiagnostic onComplete={() => setRoute('TODAY_HOME')} />;

      case 'TODAY_HOME':
        return (
          <TodayHome
            onStartMission={() => setRoute('MISSION_RUNNER')}
            onExplore={() => setRoute('FREE_PLAY')}
            onDashboard={() => setRoute('DASHBOARD')}
          />
        );

      case 'DASHBOARD':
        return <Dashboard onBack={() => setRoute('TODAY_HOME')} />;

      case 'MISSION_RUNNER':
        return <MissionRunner onMissionWin={() => setRoute('MISSION_WIN')} />;

      case 'MISSION_WIN':
        return (
          <MissionWin
            onReturnToHome={() => setRoute('TODAY_HOME')}
            onArcade={() => setRoute('ARCADE')} // Real Arcade route
          />
        );

      case 'FREE_PLAY':
        return (
          <div className="relative h-screen w-screen bg-slate-900">
            {/* Note: PlayingIsland might need props adjustments to fit new freeplay role */}
            <PlayingIsland
              key="freeplay"
              addTime={() => { }}
              remainingTime={9999}
              maxTime={9999}
              userName="Learner"
              userClass="Freeplay"
            />
            <button
              onClick={() => setRoute('TODAY_HOME')}
              className="fixed top-4 left-4 z-50 px-4 py-2 bg-white text-black rounded-lg shadow"
            >
              Back to Home
            </button>
          </div>
        );

      case 'ARCADE':
        return (
          <GamingZone
            onBackToHome={() => setRoute('TODAY_HOME')}
            remainingTime={9999}
            maxTime={9999}
          />
        );

      default:
        return <div>Route not found</div>;
    }
  };

  return (
    <main className="h-screen w-screen bg-slate-900 text-black font-sans flex flex-col select-none">
      {renderCurrentRoute()}
    </main>
  );
};

export const App: React.FC = () => {
  return (
    <PILLProvider>
      <AppContent />
    </PILLProvider>
  );
};
