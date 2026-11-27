import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Power, Sun, Wind, Zap } from 'lucide-react';
import { useCity } from '../contexts/CityContext';

export const EnergyPage: React.FC = () => {
  const { cityState, updateControls, toggleDistrictOutage, setActivePage, setOverlayMode } = useCity();

  if (!cityState) return null;

  const { energy, districts, buildings } = cityState;
  const topConsumers = [...buildings].sort((a, b) => b.energyMw - a.energyMw).slice(0, 8);

  const districtChartData = districts.map((d) => ({
    name: d.shortName,
    Demand: d.energyDemandMw,
    Supply: d.energySupplyMw,
  }));

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-emerald-400">Simulated Smart Grid · Distributed Renewables</p>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-white mt-1">
            Smart Energy Management
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => {
              setOverlayMode('energy');
              setActivePage('city3d');
            }}
            className="px-4 py-2 rounded-lg border border-white/15 hover:bg-white/10 text-xs font-medium text-slate-200 transition-colors"
          >
            View Energy Layer in 3D
          </button>
          <button
            onClick={() => updateControls({ smartGridBalancing: !cityState.controls.smartGridBalancing })}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              cityState.controls.smartGridBalancing
                ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
            }`}
          >
            Smart Grid Balancing: {cityState.controls.smartGridBalancing ? 'Enabled' : 'Manual'}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-[#0B1120] border border-white/10">
          <div className="text-xs text-slate-400">Total Grid Demand</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-white mt-1">
            {energy.totalDemandMw} MW
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Surge test: +{energy.demandSurgeTestPct}%
          </div>
        </div>
        <div className="p-5 rounded-xl bg-[#0B1120] border border-white/10">
          <div className="text-xs text-slate-400">Total Grid Supply</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-emerald-400 mt-1">
            {energy.totalSupplyMw} MW
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Reserve margin: {energy.gridReservePct}%
          </div>
        </div>
        <div className="p-5 rounded-xl bg-[#0B1120] border border-white/10">
          <div className="text-xs text-slate-400">Renewable Share</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-cyan-300 mt-1">
            {energy.renewableSharePct}%
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Solar {energy.solarMw} MW · Wind {energy.windMw} MW
          </div>
        </div>
        <div className="p-5 rounded-xl bg-[#0B1120] border border-white/10">
          <div className="text-xs text-slate-400">Hydro & Thermal Backup</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-amber-300 mt-1">
            {energy.hydroStorageMw + energy.gridThermalMw} MW
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Hydro {energy.hydroStorageMw} MW · Thermal {energy.gridThermalMw} MW
          </div>
        </div>
      </div>

      {/* Surge Simulator + District Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-6 rounded-xl bg-[#0B1120] border border-white/10 space-y-5">
          <div className="flex items-center gap-2 text-white font-semibold">
            <Zap className="w-4 h-4 text-emerald-400" />
            Demand Surge & Outage Controls
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-2">
              <span>Simulated Demand Surge</span>
              <span className="font-mono tabular-nums text-amber-300">+{cityState.controls.demandSurgePct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={60}
              step={5}
              value={cityState.controls.demandSurgePct}
              onChange={(e) => updateControls({ demandSurgePct: Number(e.target.value) })}
              className="w-full accent-emerald-400"
            />
            <div className="mt-2 flex gap-2">
              <button
                onClick={() => updateControls({ demandSurgePct: 30 })}
                className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-900 border border-white/10 hover:border-amber-400/50 text-xs text-slate-200"
              >
                Test +30% Surge
              </button>
              <button
                onClick={() => updateControls({ demandSurgePct: 0 })}
                className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-900 border border-white/10 hover:border-emerald-400/50 text-xs text-slate-200"
              >
                Reset Load
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 space-y-2.5">
            <div className="text-xs font-medium text-slate-300">District Power Grid Breakers</div>
            <div className="grid grid-cols-1 gap-2">
              {districts.map((d) => (
                <div key={d.id} className="flex items-center justify-between text-xs py-1">
                  <span className="text-slate-300 truncate">{d.shortName}</span>
                  <button
                    onClick={() => toggleDistrictOutage(d.id)}
                    className={`px-2.5 py-1 rounded-md font-medium inline-flex items-center gap-1 transition-colors ${
                      d.powerOutage
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                        : 'bg-slate-900 text-emerald-300 border border-white/10 hover:border-rose-400/40'
                    }`}
                  >
                    <Power className="w-3 h-3" />
                    {d.powerOutage ? 'Restore Power' : 'Simulate Outage'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 p-6 rounded-xl bg-[#0B1120] border border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                District Energy Demand vs. Local Generation (MW)
              </h2>
              <p className="text-xs text-slate-400">
                Solar generation responds dynamically to Time of Day ({cityState.controls.timePreset}) and Weather ({cityState.controls.weather})
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1">
                <Sun className="w-3.5 h-3.5 text-amber-400" /> {energy.solarMw} MW Solar
              </span>
              <span className="inline-flex items-center gap-1">
                <Wind className="w-3.5 h-3.5 text-cyan-400" /> {energy.windMw} MW Wind
              </span>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={districtChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} unit=" MW" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1120',
                    borderColor: 'rgba(255,255,255,0.15)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="Demand" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Supply" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Building-Level Energy Monitoring */}
      <div className="rounded-xl bg-[#0B1120] border border-white/10 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-white">
            Building-Level Energy Telemetry
          </h2>
          <span className="text-xs text-slate-400">Top consuming facilities</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900/60 text-xs text-slate-400">
              <tr>
                <th className="py-3 px-6 font-medium">Facility</th>
                <th className="py-3 px-4 font-medium">District</th>
                <th className="py-3 px-4 font-medium text-right">Demand (MW)</th>
                <th className="py-3 px-4 font-medium text-right">Local Supply (MW)</th>
                <th className="py-3 px-4 font-medium text-right">Efficiency</th>
                <th className="py-3 px-6 font-medium">Grid Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {topConsumers.map((b) => (
                <tr key={b.id} className="hover:bg-white/[0.02]">
                  <td className="py-3 px-6 font-medium text-white">{b.name}</td>
                  <td className="py-3 px-4 text-xs text-slate-400 capitalize">{b.districtId}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-amber-300">{b.energyMw}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-400">
                    {b.energyProducedMw}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">
                    {b.efficiencyPct}%
                  </td>
                  <td className="py-3 px-6 text-xs font-medium capitalize text-cyan-300">{b.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
