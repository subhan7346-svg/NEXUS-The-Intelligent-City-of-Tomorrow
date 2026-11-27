import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Bar,
} from 'recharts';
import { useCity } from '../contexts/CityContext';

export const AnalyticsPage: React.FC = () => {
  const { cityState } = useCity();
  const [rangeFilter, setRangeFilter] = useState<'all' | 'peak' | 'offpeak'>('all');
  const [playbackIdx, setPlaybackIdx] = useState<number>(7);
  const [scenarioMode, setScenarioMode] = useState<'baseline' | 'ai'>('ai');

  const filteredSeries = useMemo(() => {
    if (!cityState) return [];
    const base = cityState.analyticsSeries;
    if (rangeFilter === 'peak') return base.slice(2, 7);
    if (rangeFilter === 'offpeak') return [...base.slice(0, 2), base[7]];
    return base;
  }, [cityState, rangeFilter]);

  if (!cityState) return null;

  const snapshot = cityState.analyticsSeries[Math.min(playbackIdx, cityState.analyticsSeries.length - 1)];

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-cyan-400">Simulated Digital Twin Telemetry · Predictive Modeling</p>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-white mt-1">
            City Analytics & Predictions
          </h1>
        </div>

        {/* Range & Scenario Filter */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center bg-[#0B1120] border border-white/10 rounded-lg p-1 text-xs">
            {(
              [
                { id: 'all', label: '24h Window' },
                { id: 'peak', label: 'Peak Hours' },
                { id: 'offpeak', label: 'Off-Peak' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setRangeFilter(f.id)}
                className={`px-3 py-1.5 rounded-md transition-colors ${
                  rangeFilter === f.id ? 'bg-cyan-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center bg-[#0B1120] border border-white/10 rounded-lg p-1 text-xs">
            <button
              onClick={() => setScenarioMode('baseline')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                scenarioMode === 'baseline' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              Baseline Model
            </button>
            <button
              onClick={() => setScenarioMode('ai')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                scenarioMode === 'ai' ? 'bg-emerald-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              AI-Optimized
            </button>
          </div>
        </div>
      </div>

      {/* Historical Data Playback Bar */}
      <div className="p-5 rounded-xl bg-[#0B1120] border border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
          <div>
            <h2 className="font-display text-sm font-semibold text-white">
              Historical Telemetry Playback ({snapshot.label})
            </h2>
            <p className="text-xs text-slate-400">Scrub timeline to inspect simulated urban state snapshots</p>
          </div>
          <div className="flex flex-wrap gap-6 text-xs font-mono tabular-nums">
            <span className="text-white">Pop: {snapshot.population.toLocaleString()}</span>
            <span className="text-cyan-300">
              Traffic: {scenarioMode === 'ai' ? snapshot.aiOptimizedTrafficLoad : snapshot.trafficLoad}%
            </span>
            <span className="text-emerald-400">Renewables: {snapshot.renewableMw} MW</span>
            <span className="text-amber-300">AQI: {snapshot.aqi}</span>
            <span className="text-violet-300">EMS ETA: {snapshot.responseMinutes}m</span>
          </div>
        </div>
        <input
          type="range"
          min={0}
          max={cityState.analyticsSeries.length - 1}
          value={playbackIdx}
          onChange={(e) => setPlaybackIdx(Number(e.target.value))}
          className="w-full accent-cyan-400"
        />
      </div>

      {/* Dual Chart Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl bg-[#0B1120] border border-white/10">
          <h2 className="font-display text-base font-semibold text-white mb-1">
            Energy Demand vs. Renewable Supply Forecast (MW)
          </h2>
          <p className="text-xs text-slate-400 mb-4">Simulated 24-hour grid balance curve</p>
          <div className="h-68">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={filteredSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1120',
                    borderColor: 'rgba(255,255,255,0.15)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="energyDemandMw" name="Demand (MW)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Line
                  type="monotone"
                  dataKey="renewableMw"
                  name="Renewable Supply (MW)"
                  stroke="#10b981"
                  strokeWidth={2.5}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 rounded-xl bg-[#0B1120] border border-white/10">
          <h2 className="font-display text-base font-semibold text-white mb-1">
            Scenario Comparison: Traffic & Pollution Trends
          </h2>
          <p className="text-xs text-slate-400 mb-4">
            Comparing {scenarioMode === 'ai' ? 'AI-Optimized Corridor Dispatch' : 'Unoptimized Baseline'}
          </p>
          <div className="h-68">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={filteredSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1120',
                    borderColor: 'rgba(255,255,255,0.15)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey={scenarioMode === 'ai' ? 'aiOptimizedTrafficLoad' : 'trafficLoad'}
                  name="Traffic Load %"
                  stroke="#06b6d4"
                  strokeWidth={2.5}
                />
                <Line type="monotone" dataKey="aqi" name="City AQI" stroke="#f59e0b" strokeWidth={2} />
                <Line type="monotone" dataKey="co2Index" name="CO2 Index" stroke="#ec4899" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Infrastructure Utilization Table */}
      <div className="rounded-xl bg-[#0B1120] border border-white/10 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-white">
            District Infrastructure Utilization Summary
          </h2>
          <span className="text-xs text-slate-400">Simulated comparative dataset</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900/60 text-xs text-slate-400">
              <tr>
                <th className="py-3 px-6 font-medium">District</th>
                <th className="py-3 px-4 font-medium text-right">Population</th>
                <th className="py-3 px-4 font-medium text-right">Structures</th>
                <th className="py-3 px-4 font-medium text-right">Traffic Load</th>
                <th className="py-3 px-4 font-medium text-right">Net Energy</th>
                <th className="py-3 px-6 font-medium text-right">Water Quality</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {cityState.districts.map((d) => {
                const net = d.energySupplyMw - d.energyDemandMw;
                return (
                  <tr key={d.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-6 font-medium text-white">{d.name}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300">
                      {d.population.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300">
                      {d.buildingCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-cyan-300">
                      {d.trafficCongestionPct}%
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums ${
                        net >= 0 ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {net >= 0 ? `+${net}` : net} MW
                    </td>
                    <td className="py-3 px-6 text-right font-mono tabular-nums text-white">
                      {d.waterQualityPct}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
