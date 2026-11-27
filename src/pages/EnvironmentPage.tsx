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
import { Droplets, Leaf, Thermometer, Volume2, Wind } from 'lucide-react';
import { useCity } from '../contexts/CityContext';

export const EnvironmentPage: React.FC = () => {
  const { cityState, preferences, setActivePage, setOverlayMode } = useCity();

  if (!cityState) return null;

  const { environment, districts } = cityState;
  const formatTemp = (c: number) =>
    preferences.temperatureUnit === 'F' ? `${((c * 9) / 5 + 32).toFixed(1)}°F` : `${c.toFixed(1)}°C`;

  const worstDistrict = [...districts].sort((a, b) => b.aqi - a.aqi)[0];
  const chartData = districts.map((d) => ({
    name: d.shortName,
    AQI: d.aqi,
    CO2: Math.round(d.co2TonsPerDay / 3),
    GreenPct: d.greenCoveragePct,
  }));

  const recommendations = [
    `Deploy Bio-Canopy Civic Parks in ${worstDistrict.name} to reduce localized AQI (${worstDistrict.aqi}) and acoustic load (${worstDistrict.noiseDb} dB).`,
    cityState.controls.aiTrafficSignals
      ? 'AI traffic signals are actively curbing corridor idling emissions across Central Spine East.'
      : 'Enable AI Traffic Signals in AI Traffic module to lower urban CO2 emissions by up to 18%.',
    `Maintain citywide green canopy above 30% (currently ${environment.greenCoveragePct}%) to limit heat-island delta to +${environment.heatIslandDeltaC}°C.`,
  ];

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-teal-400">Simulated Environmental Telemetry · Air, Water & Acoustic</p>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-white mt-1">
            Environmental Monitoring
          </h1>
        </div>
        <button
          onClick={() => {
            setOverlayMode('environment');
            setActivePage('city3d');
          }}
          className="px-4 py-2 rounded-lg border border-white/15 hover:bg-white/10 text-xs font-medium text-slate-200 transition-colors self-start md:self-auto"
        >
          View Air Quality Layer in 3D
        </button>
      </div>

      {/* 6 Primary Environmental Indicators */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="p-4 rounded-xl bg-[#0B1120] border border-white/10">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Air Quality</span>
            <Wind className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-white mt-2">
            {environment.cityAqi}
          </div>
          <div className="text-xs text-slate-400 mt-0.5">
            {environment.cityAqi <= 50 ? 'Good' : environment.cityAqi <= 80 ? 'Moderate' : 'Elevated'}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#0B1120] border border-white/10">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>CO2 Output</span>
            <Leaf className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-white mt-2">
            {environment.co2TonsPerDay}
          </div>
          <div className="text-xs text-slate-400 mt-0.5">Tons / day</div>
        </div>

        <div className="p-4 rounded-xl bg-[#0B1120] border border-white/10">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Temperature</span>
            <Thermometer className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-white mt-2">
            {formatTemp(environment.avgTemperatureC)}
          </div>
          <div className="text-xs text-slate-400 mt-0.5">+{environment.heatIslandDeltaC}°C urban delta</div>
        </div>

        <div className="p-4 rounded-xl bg-[#0B1120] border border-white/10">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Acoustic Noise</span>
            <Volume2 className="w-3.5 h-3.5 text-violet-400" />
          </div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-white mt-2">
            {environment.avgNoiseDb} dB
          </div>
          <div className="text-xs text-slate-400 mt-0.5">Citywide mean</div>
        </div>

        <div className="p-4 rounded-xl bg-[#0B1120] border border-white/10">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Water Quality</span>
            <Droplets className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-cyan-300 mt-2">
            {environment.waterQualityIndex}%
          </div>
          <div className="text-xs text-slate-400 mt-0.5">Purity index</div>
        </div>

        <div className="p-4 rounded-xl bg-[#0B1120] border border-white/10">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Green Canopy</span>
            <Leaf className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-emerald-400 mt-2">
            {environment.greenCoveragePct}%
          </div>
          <div className="text-xs text-slate-400 mt-0.5">Urban land cover</div>
        </div>
      </div>

      {/* District Pollution Matrix & Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 rounded-xl bg-[#0B1120] border border-white/10">
          <h2 className="font-display text-base font-semibold text-white mb-1">
            District Air Quality & Green Canopy Comparison
          </h2>
          <p className="text-xs text-slate-400 mb-4">
            Lower AQI indicates cleaner ambient air · Simulated sensor array
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1120',
                    borderColor: 'rgba(255,255,255,0.15)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="AQI" name="Air Quality Index" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="GreenPct" name="Green Cover %" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Sustainability Recommendations */}
        <div className="p-6 rounded-xl bg-[#0B1120] border border-white/10 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Sustainability Recommendations
            </h2>
            <p className="text-xs text-slate-400 mt-1">Generated from active district telemetry</p>
            <ul className="mt-5 space-y-4">
              {recommendations.map((rec, i) => (
                <li key={i} className="text-sm text-slate-300 leading-relaxed pb-3 border-b border-white/5 last:border-0">
                  {rec}
                </li>
              ))}
            </ul>
          </div>
          <button
            onClick={() => setActivePage('development')}
            className="mt-6 w-full py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors"
          >
            Deploy Green Parks in City Builder
          </button>
        </div>
      </div>

      {/* District Heatmap Grid */}
      <div className="p-6 rounded-xl bg-[#0B1120] border border-white/10">
        <h2 className="font-display text-base font-semibold text-white mb-4">
          District Environmental Risk Heatmap
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {districts.map((d) => {
            const risk = d.aqi >= 70 ? 'Elevated Risk' : d.aqi >= 45 ? 'Moderate' : 'Nominal';
            const riskClass =
              d.aqi >= 70
                ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                : d.aqi >= 45
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300';

            return (
              <div key={d.id} className="p-4 rounded-xl bg-slate-900/50 border border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-medium text-white">{d.name}</div>
                  <span className={`px-2 py-0.5 rounded text-[11px] font-medium border ${riskClass}`}>
                    {risk}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-3 text-xs">
                  <div>
                    <div className="text-slate-400">AQI</div>
                    <div className="font-mono tabular-nums text-white font-semibold">{d.aqi}</div>
                  </div>
                  <div>
                    <div className="text-slate-400">CO2</div>
                    <div className="font-mono tabular-nums text-white font-semibold">{d.co2TonsPerDay}t</div>
                  </div>
                  <div>
                    <div className="text-slate-400">Noise</div>
                    <div className="font-mono tabular-nums text-white font-semibold">{d.noiseDb} dB</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
