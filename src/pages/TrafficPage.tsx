import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, Navigation, Sliders } from 'lucide-react';
import { useCity } from '../contexts/CityContext';

export const TrafficPage: React.FC = () => {
  const { cityState, updateControls, toggleCorridorIncident, setActivePage, setOverlayMode } = useCity();

  if (!cityState) return null;

  const avgCongestion = Math.round(
    cityState.corridors.reduce((s, c) => s + c.congestionPct, 0) / cityState.corridors.length
  );
  const avgSpeed = Math.round(
    cityState.corridors.reduce((s, c) => s + c.avgSpeedKmh, 0) / cityState.corridors.length
  );
  const totalVehicles = cityState.corridors.reduce((s, c) => s + c.vehicleCount, 0);
  const activeBottlenecks = cityState.corridors.filter((c) => c.incidentActive).length;

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-cyan-400">Simulated Urban Mobility · AI Signal Control</p>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-white mt-1">
            AI Traffic Management
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => {
              setOverlayMode('traffic');
              setActivePage('city3d');
            }}
            className="px-4 py-2 rounded-lg border border-white/15 hover:bg-white/10 text-xs font-medium text-slate-200 transition-colors"
          >
            View Traffic Layer in 3D
          </button>
          <button
            onClick={() => updateControls({ aiTrafficSignals: !cityState.controls.aiTrafficSignals })}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              cityState.controls.aiTrafficSignals
                ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
            }`}
          >
            AI Traffic Signals: {cityState.controls.aiTrafficSignals ? 'Active' : 'Disabled'}
          </button>
        </div>
      </div>

      {/* Top KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-[#0B1120] border border-white/10">
          <div className="text-xs text-slate-400">Active Vehicles</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-white mt-1">
            {totalVehicles.toLocaleString()}
          </div>
          <div className="text-xs text-slate-400 mt-1">Across 6 primary corridors</div>
        </div>
        <div className="p-5 rounded-xl bg-[#0B1120] border border-white/10">
          <div className="text-xs text-slate-400">Mean Congestion</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-cyan-300 mt-1">
            {avgCongestion}%
          </div>
          <div className="text-xs text-slate-400 mt-1">
            {cityState.controls.aiTrafficSignals ? '24% AI signal relief active' : 'Unoptimized signal timing'}
          </div>
        </div>
        <div className="p-5 rounded-xl bg-[#0B1120] border border-white/10">
          <div className="text-xs text-slate-400">Average Corridor Speed</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-white mt-1">
            {avgSpeed} km/h
          </div>
          <div className="text-xs text-slate-400 mt-1">Weather: {cityState.controls.weather}</div>
        </div>
        <div className="p-5 rounded-xl bg-[#0B1120] border border-white/10">
          <div className="text-xs text-slate-400">Corridor Bottlenecks</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-amber-400 mt-1">
            {activeBottlenecks}
          </div>
          <div className="text-xs text-slate-400 mt-1">Trigger below to test rerouting</div>
        </div>
      </div>

      {/* Simulation Controls & AI Prediction Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-6 rounded-xl bg-[#0B1120] border border-white/10 space-y-5">
          <div className="flex items-center gap-2 text-white font-semibold">
            <Sliders className="w-4 h-4 text-cyan-400" />
            Traffic Demand Simulator
          </div>
          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-2">
              <span>Commuter Volume Multiplier</span>
              <span className="font-mono tabular-nums text-cyan-300">
                {cityState.controls.trafficMultiplier.toFixed(1)}x
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.0}
              step={0.1}
              value={cityState.controls.trafficMultiplier}
              onChange={(e) => updateControls({ trafficMultiplier: Number(e.target.value) })}
              className="w-full accent-cyan-400"
            />
            <div className="flex justify-between text-[11px] text-slate-500 mt-1">
              <span>0.5x Off-Peak</span>
              <span>1.0x Normal</span>
              <span>2.0x Rush Surge</span>
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 space-y-2">
            <div className="text-xs font-medium text-slate-300">Quick Traffic Scenarios</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => updateControls({ trafficMultiplier: 1.7, timePreset: 'dusk' })}
                className="px-3 py-2 rounded-lg bg-slate-900 border border-white/10 hover:border-amber-400/50 text-xs text-slate-200 transition-colors"
              >
                Simulate Rush Hour
              </button>
              <button
                onClick={() => updateControls({ trafficMultiplier: 1.0, aiTrafficSignals: true })}
                className="px-3 py-2 rounded-lg bg-slate-900 border border-white/10 hover:border-emerald-400/50 text-xs text-slate-200 transition-colors"
              >
                Normalize Flow
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 p-6 rounded-xl bg-[#0B1120] border border-white/10">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                AI Congestion Prediction vs. Baseline Load
              </h2>
              <p className="text-xs text-slate-400">Simulated 24-hour urban corridor demand curve (%)</p>
            </div>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={cityState.analyticsSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} unit="%" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1120',
                    borderColor: 'rgba(255,255,255,0.15)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="trafficLoad"
                  name="Baseline Load %"
                  stroke="#f59e0b"
                  fill="rgba(245, 158, 11, 0.16)"
                />
                <Area
                  type="monotone"
                  dataKey="aiOptimizedTrafficLoad"
                  name="AI Signal Optimized %"
                  stroke="#06b6d4"
                  fill="rgba(6, 182, 212, 0.2)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Live Corridor Monitoring & Incident Simulation Table */}
      <div className="rounded-xl bg-[#0B1120] border border-white/10 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-white">
            Corridor Telemetry & Alternative Route Advisory
          </h2>
          <span className="text-xs text-slate-400">Click Simulate / Clear to test live 3D traffic impact</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900/60 text-xs text-slate-400">
              <tr>
                <th className="py-3 px-6 font-medium">Corridor</th>
                <th className="py-3 px-4 font-medium text-right">Vehicles</th>
                <th className="py-3 px-4 font-medium text-right">Congestion</th>
                <th className="py-3 px-4 font-medium text-right">Speed</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">AI Alt Route</th>
                <th className="py-3 px-6 font-medium text-right">Simulation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {cityState.corridors.map((cor) => {
                const stateLabel = cor.incidentActive
                  ? 'Bottleneck'
                  : cor.congestionPct >= 65
                    ? 'Heavy'
                    : cor.congestionPct >= 45
                      ? 'Moderate'
                      : 'Fluid';
                const stateColor = cor.incidentActive
                  ? 'text-rose-400'
                  : cor.congestionPct >= 65
                    ? 'text-amber-400'
                    : 'text-emerald-400';

                return (
                  <tr key={cor.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-6 font-medium text-white">{cor.name}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-300">
                      {cor.vehicleCount}/{cor.capacity}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-white">
                      {cor.congestionPct}%
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-cyan-300">
                      {cor.avgSpeedKmh} km/h
                    </td>
                    <td className={`py-3.5 px-4 text-xs font-medium ${stateColor}`}>
                      <span className="inline-flex items-center gap-1.5">
                        {cor.incidentActive ? (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        {stateLabel}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <Navigation className="w-3 h-3 text-cyan-400" />
                        {cor.recommendedAltRoute}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        onClick={() => toggleCorridorIncident(cor.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                          cor.incidentActive
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
                            : 'bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25'
                        }`}
                      >
                        {cor.incidentActive ? 'Clear Incident' : 'Simulate Accident'}
                      </button>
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
