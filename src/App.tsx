import React, { Suspense, lazy } from 'react';
import { AlertCircle, RefreshCw, X } from 'lucide-react';
import { ModuleSidebar } from './components/layout/ModuleSidebar';
import { TopNav } from './components/layout/TopNav';
import { CityProvider, useCity } from './contexts/CityContext';
import { HomePage } from './pages/HomePage';

// Lazy-load heavier analytics and 3D explorer modules for optimal bundle splitting
const CityExplorerPage = lazy(() =>
  import('./pages/CityExplorerPage').then((m) => ({ default: m.CityExplorerPage }))
);
const TrafficPage = lazy(() =>
  import('./pages/TrafficPage').then((m) => ({ default: m.TrafficPage }))
);
const EnergyPage = lazy(() =>
  import('./pages/EnergyPage').then((m) => ({ default: m.EnergyPage }))
);
const EnvironmentPage = lazy(() =>
  import('./pages/EnvironmentPage').then((m) => ({ default: m.EnvironmentPage }))
);
const EmergencyPage = lazy(() =>
  import('./pages/EmergencyPage').then((m) => ({ default: m.EmergencyPage }))
);
const AiAssistantPage = lazy(() =>
  import('./pages/AiAssistantPage').then((m) => ({ default: m.AiAssistantPage }))
);
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const DevelopmentPage = lazy(() =>
  import('./pages/DevelopmentPage').then((m) => ({ default: m.DevelopmentPage }))
);
const CityMapPage = lazy(() =>
  import('./pages/CityMapPage').then((m) => ({ default: m.CityMapPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);

const NexusWorkspace: React.FC = () => {
  const { activePage, loading, error, retryFetch, toasts, dismissToast } = useCity();

  const renderPage = () => {
    switch (activePage) {
      case 'home':
        return <HomePage />;
      case 'city3d':
        return <CityExplorerPage />;
      case 'traffic':
        return <TrafficPage />;
      case 'energy':
        return <EnergyPage />;
      case 'environment':
        return <EnvironmentPage />;
      case 'emergency':
        return <EmergencyPage />;
      case 'ai':
        return <AiAssistantPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'development':
        return <DevelopmentPage />;
      case 'map':
        return <CityMapPage />;
      case 'profile':
        return <ProfilePage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen bg-[#060A14] text-slate-100 flex flex-col">
      <TopNav />

      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {activePage !== 'home' && <ModuleSidebar />}

        <main className="flex-1 min-w-0">
          {loading ? (
            <div className="p-10 max-w-5xl mx-auto space-y-6">
              <div className="h-8 w-64 rounded-lg bg-slate-800/70" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="h-32 rounded-xl bg-slate-900/70 border border-white/5" />
                <div className="h-32 rounded-xl bg-slate-900/70 border border-white/5" />
                <div className="h-32 rounded-xl bg-slate-900/70 border border-white/5" />
              </div>
              <div className="h-72 rounded-xl bg-slate-900/70 border border-white/5" />
            </div>
          ) : error ? (
            <div className="p-10 max-w-lg mx-auto text-center space-y-4">
              <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
              <h2 className="font-display text-xl font-semibold text-white">
                Simulation Connection Unavailable
              </h2>
              <p className="text-sm text-slate-400">{error}</p>
              <button
                onClick={retryFetch}
                className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-2 transition-colors"
              >
                <RefreshCw className="w-4 h-4" /> Retry Connection
              </button>
            </div>
          ) : (
            <Suspense
              fallback={
                <div className="p-10 text-center text-sm text-slate-400">
                  Loading city telemetry module...
                </div>
              }
            >
              {renderPage()}
            </Suspense>
          )}
        </main>
      </div>

      {/* Non-intrusive Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`px-4 py-2.5 rounded-lg border text-xs flex items-center justify-between gap-3 shadow-xl ${
                t.tone === 'error'
                  ? 'bg-rose-950/95 border-rose-500/40 text-rose-200'
                  : 'bg-[#0B1120]/95 border-cyan-500/40 text-cyan-100'
              }`}
            >
              <span>{t.text}</span>
              <button onClick={() => dismissToast(t.id)} aria-label="Dismiss notification">
                <X className="w-3.5 h-3.5 opacity-70 hover:opacity-100" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <CityProvider>
      <NexusWorkspace />
    </CityProvider>
  );
}
