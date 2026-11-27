import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useCity } from '../contexts/CityContext';
import { CityOverlayMode, DistrictId } from '../types/city';

export const CityMapPage: React.FC = () => {
  const { cityState, setSelectedBuildingId, setActivePage } = useCity();
  const [activeLayer, setActiveLayer] = useState<CityOverlayMode>('standard');
  const [zoneFilter, setZoneFilter] = useState<'all' | DistrictId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [focusedDistrict, setFocusedDistrict] = useState<DistrictId>('commercial');

  const filteredBuildings = useMemo(() => {
    if (!cityState) return [];
    return cityState.buildings.filter((b) => {
      const matchesZone = zoneFilter === 'all' || b.districtId === zoneFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch = !q || b.name.toLowerCase().includes(q) || b.category.includes(q);
      return matchesZone && matchesSearch;
    });
  }, [cityState, zoneFilter, searchQuery]);

  if (!cityState) return null;

  const activeDist = cityState.districts.find((d) => d.id === focusedDistrict) ?? cityState.districts[0];

  // Map world coordinates (-60..60) into SVG viewBox (0..600 x 0..460)
  const toSvgX = (wx: number) => ((wx + 60) / 120) * 560 + 20;
  const toSvgY = (wz: number) => ((wz + 48) / 114) * 420 + 20;

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-cyan-400">Interactive Spatial Topology · Simulated Sensors</p>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-white mt-1">
            Smart City Map
          </h1>
        </div>

        {/* Layer Switcher & Search */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search buildings..."
              className="bg-[#0B1120] border border-white/15 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="flex items-center bg-[#0B1120] border border-white/10 rounded-lg p-1 text-xs">
            {(
              [
                { id: 'standard', label: 'Zones' },
                { id: 'traffic', label: 'Traffic' },
                { id: 'environment', label: 'AQI Heat' },
                { id: 'emergency', label: 'Emergency' },
              ] as { id: CityOverlayMode; label: string }[]
            ).map((l) => (
              <button
                key={l.id}
                onClick={() => setActiveLayer(l.id)}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  activeLayer === l.id ? 'bg-cyan-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Zone Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setZoneFilter('all')}
          className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
            zoneFilter === 'all'
              ? 'bg-cyan-500/20 border-cyan-400 text-white font-medium'
              : 'bg-[#0B1120] border-white/10 text-slate-300 hover:text-white'
          }`}
        >
          All Zones
        </button>
        {cityState.districts.map((d) => (
          <button
            key={d.id}
            onClick={() => {
              setZoneFilter(d.id);
              setFocusedDistrict(d.id);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
              zoneFilter === d.id
                ? 'bg-cyan-500/20 border-cyan-400 text-white font-medium'
                : 'bg-[#0B1120] border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            {d.shortName}
          </button>
        ))}
      </div>

      {/* Interactive SVG Map + Selected District Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl bg-[#0B1120] border border-white/10 p-4 overflow-hidden">
          <svg
            viewBox="0 0 600 460"
            className="w-full h-auto rounded-lg bg-[#060A14] border border-white/5"
            role="img"
            aria-label="Interactive NEXUS Smart City District Map"
          >
            {/* Harbor Waterfront Canal */}
            <rect x="20" y={toSvgY(48)} width="560" height="72" fill="#082f49" opacity="0.65" />
            <text x="300" y={toSvgY(57)} textAnchor="middle" fill="#38bdf8" fontSize="10" opacity="0.7">
              NEXUS Waterfront Canal & Harbor
            </text>

            {/* District Sectors */}
            {cityState.districts.map((d) => {
              const cx = toSvgX(d.centerX);
              const cy = toSvgY(d.centerZ);
              const isSelected = d.id === focusedDistrict;
              const envColor = d.aqi >= 70 ? '#ef4444' : d.aqi >= 45 ? '#f59e0b' : '#10b981';
              const fillColor = activeLayer === 'environment' ? envColor : d.color;

              return (
                <g
                  key={d.id}
                  className="cursor-pointer"
                  onClick={() => setFocusedDistrict(d.id)}
                >
                  <rect
                    x={cx - 76}
                    y={cy - 62}
                    width="152"
                    height="124"
                    rx="10"
                    fill={fillColor}
                    fillOpacity={activeLayer === 'environment' ? 0.24 : isSelected ? 0.2 : 0.08}
                    stroke={isSelected ? '#22d3ee' : fillColor}
                    strokeOpacity={isSelected ? 0.95 : 0.45}
                    strokeWidth={isSelected ? 2 : 1}
                  />
                  <text
                    x={cx}
                    y={cy - 44}
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize="11"
                    fontWeight="600"
                  >
                    {d.shortName}
                  </text>
                  <text x={cx} y={cy + 52} textAnchor="middle" fill="#94a3b8" fontSize="9">
                    {activeLayer === 'environment'
                      ? `AQI ${d.aqi}`
                      : activeLayer === 'traffic'
                        ? `Traffic ${d.trafficCongestionPct}%`
                        : `${d.buildingCount} Structures`}
                  </text>
                </g>
              );
            })}

            {/* Road Corridors */}
            {cityState.corridors.map((c) => {
              const stroke =
                c.incidentActive || (activeLayer === 'traffic' && c.congestionPct >= 65)
                  ? '#ef4444'
                  : activeLayer === 'traffic' && c.congestionPct >= 45
                    ? '#f59e0b'
                    : activeLayer === 'traffic'
                      ? '#10b981'
                      : '#334155';

              if (c.axis === 'z') {
                const y = toSvgY(c.coord);
                const x1 = c.id === 'cor-spine-west' ? toSvgX(-54) : c.id === 'cor-spine-east' ? toSvgX(-18) : toSvgX(-54);
                const x2 = c.id === 'cor-spine-west' ? toSvgX(-18) : toSvgX(54);
                return (
                  <line
                    key={c.id}
                    x1={x1}
                    y1={y}
                    x2={x2}
                    y2={y}
                    stroke={stroke}
                    strokeWidth={activeLayer === 'traffic' ? 4 : 2.5}
                    strokeDasharray={c.incidentActive ? '5 3' : undefined}
                  />
                );
              } else {
                const x = toSvgX(c.coord);
                return (
                  <line
                    key={c.id}
                    x1={x}
                    y1={toSvgY(-44)}
                    x2={x}
                    y2={toSvgY(46)}
                    stroke={stroke}
                    strokeWidth={activeLayer === 'traffic' ? 4 : 2.5}
                  />
                );
              }
            })}

            {/* Building Markers */}
            {filteredBuildings.map((b) => (
              <g
                key={b.id}
                className="cursor-pointer"
                onClick={() => {
                  setSelectedBuildingId(b.id);
                  setActivePage('city3d');
                }}
              >
                <circle
                  cx={toSvgX(b.x)}
                  cy={toSvgY(b.z)}
                  r={b.isUserBuilt ? 5 : 4}
                  fill={b.status === 'outage' ? '#ef4444' : b.energyProducedMw > 20 ? '#10b981' : '#38bdf8'}
                  stroke="#060A14"
                  strokeWidth="1.2"
                >
                  <title>{`${b.name} (${b.districtId})`}</title>
                </circle>
              </g>
            ))}

            {/* Emergency Incident Markers */}
            {cityState.incidents.map((inc) => (
              <g key={inc.id}>
                <circle
                  cx={toSvgX(inc.x)}
                  cy={toSvgY(inc.z)}
                  r="8"
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="2"
                />
                <circle cx={toSvgX(inc.x)} cy={toSvgY(inc.z)} r="3.5" fill="#ef4444">
                  <title>{inc.title}</title>
                </circle>
              </g>
            ))}
          </svg>
        </div>

        {/* Selected District Telemetry Panel */}
        <div className="p-6 rounded-xl bg-[#0B1120] border border-white/10 flex flex-col justify-between space-y-5">
          <div>
            <div className="text-xs text-cyan-400">Selected District</div>
            <h2 className="font-display text-xl font-semibold text-white mt-0.5">{activeDist.name}</h2>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-900/60 border border-white/5">
                <div className="text-slate-400">Population</div>
                <div className="font-mono tabular-nums text-white font-semibold mt-0.5">
                  {activeDist.population.toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-900/60 border border-white/5">
                <div className="text-slate-400">Traffic Load</div>
                <div className="font-mono tabular-nums text-cyan-300 font-semibold mt-0.5">
                  {activeDist.trafficCongestionPct}% ({activeDist.avgSpeedKmh} km/h)
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-900/60 border border-white/5">
                <div className="text-slate-400">Energy Demand</div>
                <div className="font-mono tabular-nums text-amber-300 font-semibold mt-0.5">
                  {activeDist.energyDemandMw} MW
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-900/60 border border-white/5">
                <div className="text-slate-400">Air Quality</div>
                <div className="font-mono tabular-nums text-emerald-400 font-semibold mt-0.5">
                  {activeDist.aqi} AQI
                </div>
              </div>
            </div>

            <div className="mt-5">
              <div className="text-xs font-medium text-slate-300 mb-2">
                Matching Structures ({filteredBuildings.length})
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {filteredBuildings.length === 0 ? (
                  <div className="text-xs text-slate-500 py-4">No structures match your search filter.</div>
                ) : (
                  filteredBuildings.map((b) => (
                    <button
                      key={b.id}
                      onClick={() => {
                        setSelectedBuildingId(b.id);
                        setActivePage('city3d');
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg bg-slate-900/50 hover:bg-slate-800/70 border border-white/5 text-xs flex items-center justify-between transition-colors"
                    >
                      <span className="text-slate-200 truncate">{b.name}</span>
                      <span className="font-mono tabular-nums text-cyan-400 ml-2 shrink-0">
                        Lv.{b.level}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          <button
            onClick={() => setActivePage('city3d')}
            className="w-full py-2.5 px-4 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs transition-colors"
          >
            Open Interactive 3D City
          </button>
        </div>
      </div>
    </div>
  );
};
