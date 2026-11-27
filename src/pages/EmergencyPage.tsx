import React, { useState } from 'react';
import { CheckCircle2, Flame, HeartPulse, ShieldAlert, Siren, ZapOff } from 'lucide-react';
import { useCity } from '../contexts/CityContext';
import { DistrictId, EmergencySeverity, EmergencyType } from '../types/city';

export const EmergencyPage: React.FC = () => {
  const { cityState, dispatchEmergency, resolveIncident, setActivePage, setOverlayMode } = useCity();
  const [selectedType, setSelectedType] = useState<EmergencyType>('fire');
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictId>('commercial');
  const [selectedSeverity, setSelectedSeverity] = useState<EmergencySeverity>('high');

  if (!cityState) return null;

  const { emergencyReadiness, incidents, districts } = cityState;

  const handleDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    dispatchEmergency(selectedType, selectedDistrict, selectedSeverity);
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-rose-400">Simulated Emergency Dispatch · Readiness Telemetry</p>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-white mt-1">
            Emergency Response Center
          </h1>
        </div>
        <button
          onClick={() => {
            setOverlayMode('emergency');
            setActivePage('city3d');
          }}
          className="px-4 py-2 rounded-lg border border-white/15 hover:bg-white/10 text-xs font-medium text-slate-200 transition-colors self-start md:self-auto"
        >
          Inspect Beacons in 3D City
        </button>
      </div>

      {/* Readiness KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-[#0B1120] border border-white/10">
          <div className="text-xs text-slate-400">Active Incidents</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-rose-400 mt-1">
            {emergencyReadiness.activeCount}
          </div>
          <div className="text-xs text-slate-400 mt-1">Simulated alerts</div>
        </div>
        <div className="p-5 rounded-xl bg-[#0B1120] border border-white/10">
          <div className="text-xs text-slate-400">Fire Response Units</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-white mt-1">
            {emergencyReadiness.availableFireUnits}/{emergencyReadiness.totalFireUnits}
          </div>
          <div className="text-xs text-slate-400 mt-1">Ready for deployment</div>
        </div>
        <div className="p-5 rounded-xl bg-[#0B1120] border border-white/10">
          <div className="text-xs text-slate-400">Medical Fleet & Beds</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-cyan-300 mt-1">
            {emergencyReadiness.availableAmbulances}/{emergencyReadiness.totalAmbulances}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Hospital capacity: {emergencyReadiness.hospitalBedOccupancyPct}% occupied
          </div>
        </div>
        <div className="p-5 rounded-xl bg-[#0B1120] border border-white/10">
          <div className="text-xs text-slate-400">Mean Response Time</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-emerald-400 mt-1">
            {emergencyReadiness.avgResponseMinutes} min
          </div>
          <div className="text-xs text-slate-400 mt-1">Coupled to live traffic load</div>
        </div>
      </div>

      {/* Dispatch Simulator + Active Incident Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleDispatch}
          className="p-6 rounded-xl bg-[#0B1120] border border-white/10 space-y-4"
        >
          <div className="flex items-center gap-2 text-white font-semibold">
            <Siren className="w-4 h-4 text-rose-400" />
            Trigger Simulated Emergency
          </div>
          <p className="text-xs text-slate-400">
            Spawn an incident to test unit dispatch, 3D beacon tracking, and response time impact.
          </p>

          <div>
            <label className="block text-xs text-slate-300 mb-1.5">Incident Type</label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'fire', label: 'Fire Alert', icon: <Flame className="w-3.5 h-3.5" /> },
                  { id: 'medical', label: 'Medical', icon: <HeartPulse className="w-3.5 h-3.5" /> },
                  { id: 'traffic_accident', label: 'Collision', icon: <ShieldAlert className="w-3.5 h-3.5" /> },
                  { id: 'grid_fault', label: 'Grid Fault', icon: <ZapOff className="w-3.5 h-3.5" /> },
                ] as const
              ).map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setSelectedType(item.id)}
                  className={`px-3 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 border transition-colors ${
                    selectedType === item.id
                      ? 'bg-rose-500/20 border-rose-400 text-white font-medium'
                      : 'bg-slate-900 border-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="em-district" className="block text-xs text-slate-300 mb-1.5">
              Target District
            </label>
            <select
              id="em-district"
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value as DistrictId)}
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
            <label htmlFor="em-severity" className="block text-xs text-slate-300 mb-1.5">
              Severity Level
            </label>
            <select
              id="em-severity"
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value as EmergencySeverity)}
              className="w-full bg-slate-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
            >
              <option value="low">Low</option>
              <option value="moderate">Moderate</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-semibold text-xs transition-colors"
          >
            Simulate & Dispatch Unit
          </button>
        </form>

        {/* Active Incidents Queue */}
        <div className="lg:col-span-2 p-6 rounded-xl bg-[#0B1120] border border-white/10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-white">
              Active Incident Queue & Unit Tracking
            </h2>
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              {incidents.length} open
            </span>
          </div>

          {incidents.length === 0 ? (
            <div className="py-14 text-center border border-dashed border-white/10 rounded-xl">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <div className="text-sm font-medium text-white">All Districts Nominal</div>
              <p className="text-xs text-slate-400 mt-1">
                No active emergencies. Trigger a simulation on the left to test response coordination.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {incidents.map((inc) => (
                <div
                  key={inc.id}
                  className="p-4 rounded-xl bg-slate-900/60 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold uppercase text-rose-400">{inc.severity}</span>
                      <span className="text-slate-500">·</span>
                      <span className="text-cyan-300 capitalize">{inc.districtId}</span>
                      <span className="text-slate-500">·</span>
                      <span className="font-mono tabular-nums text-slate-300">
                        ETA {inc.etaMinutes}m
                      </span>
                    </div>
                    <div className="font-medium text-white text-sm">{inc.title}</div>
                    <div className="text-xs text-slate-400">
                      Assigned: {inc.assignedUnit} · Status: <span className="capitalize text-slate-200">{inc.status}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => resolveIncident(inc.id)}
                    className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap shrink-0"
                  >
                    Resolve Incident (+120 CR)
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
