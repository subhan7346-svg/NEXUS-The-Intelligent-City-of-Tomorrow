import React from 'react';
import { AppPageId, useCity } from '../../contexts/CityContext';

export const TopNav: React.FC = () => {
  const { activePage, setActivePage } = useCity();

  const links: { id: AppPageId; label: string }[] = [
    { id: 'home', label: 'Overview' },
    { id: 'city3d', label: '3D City' },
    { id: 'traffic', label: 'Operations' },
    { id: 'analytics', label: 'Analytics' },
    { id: 'development', label: 'Develop' },
  ];

  return (
    <header className="sticky top-0 z-40 h-16 px-6 bg-[#060A14]/95 border-b border-white/10 flex items-center justify-between gap-8">
      {/* Zone 1: Single-line brand wordmark */}
      <button
        onClick={() => setActivePage('home')}
        className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-cyan-300 transition-colors"
      >
        NEXUS
      </button>

      {/* Zone 2: Clean single-line navigation links */}
      <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
        {links.map((link) => {
          const isActive = activePage === link.id;
          return (
            <button
              key={link.id}
              onClick={() => setActivePage(link.id)}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                isActive
                  ? 'text-cyan-300 border-cyan-400'
                  : 'text-slate-300 border-transparent hover:text-white hover:border-white/30'
              }`}
            >
              {link.label}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single primary action */}
      <div className="flex items-center shrink-0">
        <button
          onClick={() => setActivePage(activePage === 'ai' ? 'city3d' : 'ai')}
          className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          {activePage === 'ai' ? 'Open 3D Twin' : 'Ask NEXUS AI'}
        </button>
      </div>
    </header>
  );
};
