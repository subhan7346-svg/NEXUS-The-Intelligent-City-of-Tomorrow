import React, { useState } from 'react';
import { ArrowUpCircle, CheckCircle2, Hammer, Target } from 'lucide-react';
import { useCity } from '../contexts/CityContext';
import { BUILD_BLUEPRINTS, BuildingCategory, DistrictId } from '../types/city';

export const DevelopmentPage: React.FC = () => {
  const { cityState, buildStructure, upgradeBuilding, setActivePage, setSelectedBuildingId } = useCity();
  const [selectedCategory, setSelectedCategory] = useState<BuildingCategory>('solar_array');
  const [targetDistrict, setTargetDistrict] = useState<DistrictId>('energy');
  const [customName, setCustomName] = useState('');
  const [filterDistrict, setFilterDistrict] = useState<'all' | DistrictId>('all');

  if (!cityState) return null;

  const { profile, districts, buildings } = cityState;
  const activeBlueprint = BUILD_BLUEPRINTS.find((b) => b.category === selectedCategory) ?? BUILD_BLUEPRINTS[0];
  const canAfford = profile.credits >= activeBlueprint.costCredits;

  const filteredBuildings =
    filterDistrict === 'all' ? buildings : buildings.filter((b) => b.districtId === filterDistrict);

  const handleConstruct = async (e: React.FormEvent) => {
    e.preventDefault();
    await buildStructure(selectedCategory, targetDistrict, customName || undefined);
    setCustomName('');
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-amber-400">Simulated Urban Expansion · Virtual Credits Only</p>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-white mt-1">
            City Development Mode
          </h1>
        </div>
        <div className="flex items-center gap-6 text-sm">
          <div>
            <span className="text-slate-400 text-xs">Available Credits: </span>
            <span className="font-mono tabular-nums font-semibold text-cyan-300">
              {profile.credits.toLocaleString()} CR
            </span>
          </div>
          <button
            onClick={() => setActivePage('city3d')}
            className="px-4 py-2 rounded-lg border border-white/15 hover:bg-white/10 text-xs font-medium text-white transition-colors"
          >
            Inspect in 3D City
          </button>
        </div>
      </div>

      {/* Construction Panel + Missions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleConstruct}
          className="lg:col-span-2 p-6 rounded-xl bg-[#0B1120] border border-white/10 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
              <Hammer className="w-4 h-4 text-cyan-400" />
              Deploy New Smart Infrastructure
            </h2>
            <span className="text-xs text-slate-400">Updates 3D Twin & District Metrics Immediately</span>
          </div>

          {/* Blueprint Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {BUILD_BLUEPRINTS.map((bp) => {
              const selected = bp.category === selectedCategory;
              return (
                <button
                  type="button"
                  key={bp.category}
                  onClick={() => setSelectedCategory(bp.category)}
                  className={`text-left p-3.5 rounded-xl border transition-colors ${
                    selected
                      ? 'bg-cyan-500/15 border-cyan-400 text-white'
                      : 'bg-slate-900/60 border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono tabular-nums text-cyan-300">{bp.costCredits} CR</span>
                    <span className="font-mono tabular-nums text-emerald-400">+{bp.xpReward} XP</span>
                  </div>
                  <div className="font-medium text-sm text-white mt-1.5">{bp.name}</div>
                  <div className="text-[11px] text-slate-400 mt-1 line-clamp-2">{bp.description}</div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div>
              <label htmlFor="dev-district" className="block text-xs text-slate-300 mb-1.5">
                Target District
              </label>
              <select
                id="dev-district"
                value={targetDistrict}
                onChange={(e) => setTargetDistrict(e.target.value as DistrictId)}
                className="w-full bg-slate-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
              >
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="dev-name" className="block text-xs text-slate-300 mb-1.5">
                Structure Name (Optional)
              </label>
              <input
                id="dev-name"
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={activeBlueprint.name}
                className="w-full bg-slate-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={!canAfford}
                className="w-full py-2 px-4 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-semibold text-xs transition-colors"
              >
                {canAfford
                  ? `Construct (${activeBlueprint.costCredits} CR)`
                  : `Need ${activeBlueprint.costCredits} CR`}
              </button>
            </div>
          </div>
        </form>

        {/* Active City Development Missions */}
        <div className="p-6 rounded-xl bg-[#0B1120] border border-white/10 space-y-4">
          <div className="flex items-center gap-2 text-white font-semibold">
            <Target className="w-4 h-4 text-emerald-400" />
            Development Missions
          </div>
          <div className="space-y-3">
            {profile.missions.map((m) => (
              <div key={m.id} className="p-3.5 rounded-lg bg-slate-900/60 border border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-white">{m.title}</div>
                  {m.completed ? (
                    <span className="text-[11px] text-emerald-400 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Complete
                    </span>
                  ) : (
                    <span className="font-mono tabular-nums text-[11px] text-cyan-300">
                      {m.progress}/{m.target}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{m.description}</p>
                <div className="text-[11px] font-mono tabular-nums text-amber-300 mt-1.5">
                  Reward: +{m.rewardCredits} CR · +{m.rewardXp} XP
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Infrastructure Upgrade Directory */}
      <div className="rounded-xl bg-[#0B1120] border border-white/10 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-white">
            Existing Structures & Infrastructure Upgrades
          </h2>
          <select
            aria-label="Filter structures by district"
            value={filterDistrict}
            onChange={(e) => setFilterDistrict(e.target.value as 'all' | DistrictId)}
            className="bg-slate-900 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400"
          >
            <option value="all">All Districts ({buildings.length})</option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.buildingCount})
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900/60 text-xs text-slate-400">
              <tr>
                <th className="py-3 px-6 font-medium">Structure</th>
                <th className="py-3 px-4 font-medium">District</th>
                <th className="py-3 px-4 font-medium text-right">Level</th>
                <th className="py-3 px-4 font-medium text-right">Efficiency</th>
                <th className="py-3 px-4 font-medium text-right">Energy Net</th>
                <th className="py-3 px-6 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredBuildings.map((b) => {
                const cost = 220 * b.level;
                const net = b.energyProducedMw - b.energyMw;
                return (
                  <tr key={b.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-6 font-medium text-white">{b.name}</td>
                    <td className="py-3 px-4 text-xs text-slate-400 capitalize">{b.districtId}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-cyan-300">
                      Lv.{b.level}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">
                      {b.efficiencyPct}%
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums ${
                        net >= 0 ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {net >= 0 ? `+${net}` : net} MW
                    </td>
                    <td className="py-3 px-6 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => {
                          setSelectedBuildingId(b.id);
                          setActivePage('city3d');
                        }}
                        className="px-2.5 py-1 rounded-md border border-white/15 hover:bg-white/10 text-xs text-slate-200"
                      >
                        3D View
                      </button>
                      <button
                        disabled={profile.credits < cost}
                        onClick={() => upgradeBuilding(b.id)}
                        className="px-2.5 py-1 rounded-md bg-cyan-500/20 border border-cyan-500/40 hover:bg-cyan-500/30 disabled:opacity-40 text-xs text-cyan-200 inline-flex items-center gap-1"
                      >
                        <ArrowUpCircle className="w-3 h-3" />
                        Upgrade ({cost} CR)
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
