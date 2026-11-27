import React, { useState } from 'react';
import {
  Activity,
  Bot,
  Box,
  Car,
  Hammer,
  Home,
  Leaf,
  Map as MapIcon,
  Menu,
  ShieldAlert,
  User,
  X,
  Zap,
} from 'lucide-react';
import { AppPageId, useCity } from '../../contexts/CityContext';

const NAV_ITEMS: { id: AppPageId; label: string; icon: React.ReactNode }[] = [
  { id: 'home', label: 'Command Home', icon: <Home className="w-4 h-4" /> },
  { id: 'city3d', label: '3D Digital Twin', icon: <Box className="w-4 h-4" /> },
  { id: 'traffic', label: 'AI Traffic', icon: <Car className="w-4 h-4" /> },
  { id: 'energy', label: 'Smart Energy', icon: <Zap className="w-4 h-4" /> },
  { id: 'environment', label: 'Environment', icon: <Leaf className="w-4 h-4" /> },
  { id: 'emergency', label: 'Emergency Ops', icon: <ShieldAlert className="w-4 h-4" /> },
  { id: 'ai', label: 'NEXUS AI', icon: <Bot className="w-4 h-4" /> },
  { id: 'analytics', label: 'Analytics', icon: <Activity className="w-4 h-4" /> },
  { id: 'development', label: 'City Builder', icon: <Hammer className="w-4 h-4" /> },
  { id: 'map', label: 'City Map', icon: <MapIcon className="w-4 h-4" /> },
  { id: 'profile', label: 'Profile & Rank', icon: <User className="w-4 h-4" /> },
];

export const ModuleSidebar: React.FC = () => {
  const { activePage, setActivePage, cityState } = useCity();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: AppPageId) => {
    setActivePage(id);
    setMobileOpen(false);
  };

  const renderLinks = () => (
    <div className="flex flex-col gap-1 p-3">
      <div className="px-3 py-2 text-xs font-medium text-slate-400">
        Simulated City Modules
      </div>
      {NAV_ITEMS.map((item) => {
        const active = activePage === item.id;
        return (
          <button
            key={item.id}
            onClick={() => handleNav(item.id)}
            className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm transition-colors text-left ${
              active
                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-medium'
                : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
            }`}
          >
            <span className="flex items-center gap-2.5 truncate">
              {item.icon}
              <span className="truncate">{item.label}</span>
            </span>
            {item.id === 'emergency' && (cityState?.emergencyReadiness.activeCount ?? 0) > 0 && (
              <span className="font-mono tabular-nums text-xs text-rose-400">
                {cityState?.emergencyReadiness.activeCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      {/* Mobile module drawer trigger */}
      <div className="lg:hidden px-4 py-2 border-b border-white/10 bg-[#0B1120] flex items-center justify-between">
        <span className="text-xs text-slate-300">
          Module: <strong className="text-white">{NAV_ITEMS.find((i) => i.id === activePage)?.label}</strong>
        </span>
        <button
          onClick={() => setMobileOpen((o) => !o)}
          className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-slate-200 inline-flex items-center gap-1.5"
        >
          {mobileOpen ? <X className="w-3.5 h-3.5" /> : <Menu className="w-3.5 h-3.5" />}
          Modules
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden bg-[#0B1120] border-b border-white/10">{renderLinks()}</div>
      )}

      {/* Desktop persistent workspace rail */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-white/10 bg-[#090E1B] min-h-[calc(100vh-4rem)] justify-between">
        {renderLinks()}
        {cityState && (
          <div className="p-4 m-3 rounded-xl bg-slate-900/60 border border-white/10 text-xs">
            <div className="text-slate-400">Operator Credits</div>
            <div className="font-mono tabular-nums text-base font-semibold text-cyan-300 mt-0.5">
              {cityState.profile.credits.toLocaleString()} CR
            </div>
            <div className="mt-2 text-slate-400 flex items-center justify-between">
              <span>Level {cityState.profile.level}</span>
              <span className="font-mono tabular-nums">
                {cityState.profile.xp}/{cityState.profile.xpToNextLevel} XP
              </span>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-cyan-400 transition-all"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((cityState.profile.xp / Math.max(1, cityState.profile.xpToNextLevel)) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>
        )}
      </aside>
    </>
  );
};
