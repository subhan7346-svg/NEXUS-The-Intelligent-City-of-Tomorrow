import React from 'react';
import { ArrowRight, Bot, Car, Hammer, Leaf, ShieldAlert, Zap } from 'lucide-react';
import { CityViewport } from '../components/three/CityViewport';
import { AppPageId, useCity } from '../contexts/CityContext';

export const HomePage: React.FC = () => {
  const { cityState, setActivePage } = useCity();

  const avgCongestion = cityState
    ? Math.round(
        cityState.districts.reduce((sum, d) => sum + d.trafficCongestionPct, 0) /
          Math.max(1, cityState.districts.length)
      )
    : 41;

  const capabilities: {
    id: AppPageId;
    title: string;
    metric: string;
    description: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'traffic',
      title: 'AI Traffic Orchestration',
      metric: `${avgCongestion}% avg load`,
      description: 'Real-time corridor density monitoring, signal synchronization, and incident rerouting.',
      icon: <Car className="w-5 h-5 text-cyan-400" />,
    },
    {
      id: 'energy',
      title: 'Smart Grid & Renewables',
      metric: `${cityState?.energy.renewableSharePct ?? 61}% renewable`,
      description: 'Live solar, wind, and hydro storage balancing with outage resilience testing.',
      icon: <Zap className="w-5 h-5 text-emerald-400" />,
    },
    {
      id: 'environment',
      title: 'Environmental Telemetry',
      metric: `AQI ${cityState?.environment.cityAqi ?? 48}`,
      description: 'District air quality, CO2 output, urban heat-island delta, and water quality tracking.',
      icon: <Leaf className="w-5 h-5 text-teal-400" />,
    },
    {
      id: 'emergency',
      title: 'Emergency Command',
      metric: `${cityState?.emergencyReadiness.avgResponseMinutes ?? 4.1}m avg ETA`,
      description: 'Simulated fire, medical, and transit dispatch with hospital readiness monitoring.',
      icon: <ShieldAlert className="w-5 h-5 text-rose-400" />,
    },
    {
      id: 'development',
      title: 'City Development Mode',
      metric: `${cityState?.profile.credits.toLocaleString() ?? '2,450'} credits`,
      description: 'Deploy solar arrays, eco-towers, parks, and transit hubs directly into the 3D twin.',
      icon: <Hammer className="w-5 h-5 text-amber-400" />,
    },
    {
      id: 'ai',
      title: 'NEXUS AI Analyst',
      metric: 'Live telemetry context',
      description: 'Ask natural-language questions on grid surges, pollution hotspots, and traffic.',
      icon: <Bot className="w-5 h-5 text-violet-400" />,
    },
  ];

  return (
    <div className="flex flex-col">
      {/* Hero with Live Interactive 3D Futuristic City */}
      <section className="relative h-[78vh] min-h-[540px] max-h-[820px] w-full overflow-hidden border-b border-white/10">
        <CityViewport interactiveHero heightClass="h-full" />

        {/* Measured gradient scrim for WCAG AA legibility without obscuring the 3D skyline */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060A14]/92 via-[#060A14]/60 to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060A14] via-transparent to-transparent" />

        <div className="relative z-10 h-full max-w-7xl mx-auto px-6 md:px-10 flex flex-col justify-center pointer-events-none">
          <div className="max-w-2xl pointer-events-auto">
            <p className="text-sm font-medium text-cyan-300 tracking-wide">
              One City. Infinite Intelligence.
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight mt-3 leading-[1.08] [text-wrap:balance]">
              Welcome to the Future of Urban Intelligence.
            </h1>
            <p className="text-base text-slate-300 mt-5 max-w-xl leading-relaxed">
              NEXUS is an interactive 3D digital twin for exploring, simulating, and managing smart
              infrastructure, energy grids, autonomous transit, and environmental telemetry in real time.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                onClick={() => setActivePage('city3d')}
                className="px-6 py-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                Enter City Command Center
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => setActivePage('map')}
                className="px-6 py-3 rounded-lg border border-white/20 bg-[#0B1120]/80 hover:bg-white/10 text-white font-medium text-sm transition-colors whitespace-nowrap"
              >
                Explore NEXUS
              </button>
            </div>
            <p className="text-xs text-slate-400 mt-4">
              All telemetry shown reflects an interactive urban simulation model.
            </p>
          </div>
        </div>
      </section>

      {/* Full-Width Live City Statistics Strip */}
      <section className="bg-[#080D1A] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 md:px-10 py-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
          <div>
            <div className="text-xs text-slate-400">Simulated Population</div>
            <div className="font-mono tabular-nums text-2xl font-semibold text-white mt-1">
              {cityState ? cityState.population.toLocaleString() : '313,500'}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Traffic Conditions</div>
            <div className="font-mono tabular-nums text-2xl font-semibold text-cyan-300 mt-1">
              {avgCongestion}% Load
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Energy Consumption</div>
            <div className="font-mono tabular-nums text-2xl font-semibold text-emerald-400 mt-1">
              {cityState ? `${cityState.energy.totalDemandMw} MW` : '913 MW'}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Air Quality Index</div>
            <div className="font-mono tabular-nums text-2xl font-semibold text-white mt-1">
              {cityState ? `${cityState.environment.cityAqi} AQI` : '48 AQI'}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Emergency Alerts</div>
            <div className="font-mono tabular-nums text-2xl font-semibold text-amber-400 mt-1">
              {cityState ? `${cityState.emergencyReadiness.activeCount} Active` : '1 Active'}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Smart-City Capabilities */}
      <section className="max-w-7xl mx-auto w-full px-6 md:px-10 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-white">
              Integrated Urban Intelligence Modules
            </h2>
            <p className="text-sm text-slate-400 mt-1.5">
              Select any subsystem below to inspect telemetry, run simulations, or deploy new infrastructure.
            </p>
          </div>
          <span className="text-xs text-slate-400 font-mono tabular-nums">
            City Performance Score: {cityState?.cityScore ?? 86}/100
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {capabilities.map((cap) => (
            <button
              key={cap.id}
              onClick={() => setActivePage(cap.id)}
              className="group text-left p-6 rounded-xl bg-[#0B1120] border border-white/10 hover:border-cyan-400/50 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  {cap.icon}
                  <span className="text-xs font-mono tabular-nums text-slate-400">{cap.metric}</span>
                </div>
                <h3 className="font-display text-lg font-semibold text-white mt-4 group-hover:text-cyan-300 transition-colors">
                  {cap.title}
                </h3>
                <p className="text-sm text-slate-400 mt-2 leading-relaxed">{cap.description}</p>
              </div>
              <div className="mt-5 text-xs font-medium text-cyan-400 inline-flex items-center gap-1">
                Open Module <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
