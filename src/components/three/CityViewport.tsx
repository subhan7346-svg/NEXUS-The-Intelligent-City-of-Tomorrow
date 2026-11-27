import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  CloudFog,
  CloudLightning,
  CloudRain,
  Layers,
  Monitor,
  Moon,
  Sun,
  Sunrise,
  Sunset,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { useCity } from '../../contexts/CityContext';
import { CameraPreset, CityEngine } from '../../three/CityEngine';
import { CityOverlayMode, TimeOfDayPreset, WeatherCondition } from '../../types/city';

const FALLBACK_CITY_IMAGE = '/src/assets/images/nexus_city_fallback_1795778451959.jpg';

interface CityViewportProps {
  interactiveHero?: boolean;
  heightClass?: string;
}

export const CityViewport: React.FC<CityViewportProps> = ({
  interactiveHero = false,
  heightClass = 'h-full min-h-[540px]',
}) => {
  const {
    cityState,
    preferences,
    updatePreferences,
    overlayMode,
    setOverlayMode,
    selectedBuildingId,
    setSelectedBuildingId,
    updateControls,
    upgradeBuilding,
    setActivePage,
  } = useCity();

  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CityEngine | null>(null);
  const [webglLost, setWebglLost] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(interactiveHero);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');

  const use2dFallback = preferences.lowPerformance2dMode || webglLost;

  // Initialize Three.js engine once
  useEffect(() => {
    if (use2dFallback || !mountRef.current) return;

    const engine = new CityEngine(mountRef.current, {
      onSelectBuilding: (id) => setSelectedBuildingId(id),
      onWebglLost: () => setWebglLost(true),
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [use2dFallback, setSelectedBuildingId]);

  // Sync city state into Three.js without tearing down canvas
  useEffect(() => {
    if (engineRef.current && cityState) {
      engineRef.current.syncState(cityState);
    }
  }, [cityState]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setOverlayMode(overlayMode);
    }
  }, [overlayMode]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setSelectedBuilding(selectedBuildingId);
    }
  }, [selectedBuildingId]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setReducedMotion(preferences.reducedMotion);
    }
  }, [preferences.reducedMotion]);

  const selectedBuilding = useMemo(
    () => cityState?.buildings.find((b) => b.id === selectedBuildingId) ?? null,
    [cityState, selectedBuildingId]
  );

  const selectedDistrict = useMemo(
    () => cityState?.districts.find((d) => d.id === selectedBuilding?.districtId) ?? null,
    [cityState, selectedBuilding]
  );

  const handleCameraPreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    engineRef.current?.flyToPreset(preset);
  };

  const weatherOptions: { id: WeatherCondition; label: string; icon: React.ReactNode }[] = [
    { id: 'clear', label: 'Clear', icon: <Sun className="w-3.5 h-3.5" /> },
    { id: 'rain', label: 'Rain', icon: <CloudRain className="w-3.5 h-3.5" /> },
    { id: 'fog', label: 'Fog', icon: <CloudFog className="w-3.5 h-3.5" /> },
    { id: 'storm', label: 'Storm', icon: <CloudLightning className="w-3.5 h-3.5" /> },
  ];

  const timeOptions: { id: TimeOfDayPreset; label: string; icon: React.ReactNode }[] = [
    { id: 'dawn', label: 'Dawn', icon: <Sunrise className="w-3.5 h-3.5" /> },
    { id: 'midday', label: 'Day', icon: <Sun className="w-3.5 h-3.5" /> },
    { id: 'dusk', label: 'Dusk', icon: <Sunset className="w-3.5 h-3.5" /> },
    { id: 'night', label: 'Night', icon: <Moon className="w-3.5 h-3.5" /> },
  ];

  const overlayOptions: { id: CityOverlayMode; label: string }[] = [
    { id: 'standard', label: 'Standard' },
    { id: 'traffic', label: 'Traffic' },
    { id: 'energy', label: 'Energy' },
    { id: 'environment', label: 'Air Quality' },
    { id: 'emergency', label: 'Emergency' },
  ];

  const presetOptions: { id: CameraPreset; label: string }[] = [
    { id: 'overview', label: 'City Overview' },
    { id: 'commercial', label: 'Commercial' },
    { id: 'residential', label: 'Residential' },
    { id: 'energy', label: 'Green Energy' },
    { id: 'healthcare', label: 'Healthcare' },
    { id: 'transport', label: 'Transport' },
    { id: 'industrial', label: 'Industrial' },
    { id: 'bridge', label: 'Harbor Bridge' },
  ];

  return (
    <div className={`relative w-full overflow-hidden bg-[#060A14] ${heightClass}`}>
      {/* Dedicated WebGL Mount OR Crisp 2D Fallback */}
      {use2dFallback ? (
        <div className="relative w-full h-full">
          <img
            src={FALLBACK_CITY_IMAGE}
            alt="NEXUS Smart City 2D Aerial Overview"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060A14] via-[#060A14]/35 to-[#060A14]/50" />
          <div className="absolute top-4 left-4 px-3 py-1.5 rounded-lg bg-[#0B1120]/90 border border-white/10 text-xs text-cyan-300">
            2D Performance Mode Active · Simulated Digital Twin
          </div>
          {!interactiveHero && cityState && (
            <div className="absolute inset-0 flex items-center justify-center p-6 pointer-events-none">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-w-3xl w-full pointer-events-auto">
                {cityState.districts.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => {
                      const firstB = cityState.buildings.find((b) => b.districtId === d.id);
                      if (firstB) setSelectedBuildingId(firstB.id);
                    }}
                    className="text-left p-3.5 rounded-xl bg-[#0B1120]/90 border border-white/15 hover:border-cyan-400/60 transition-colors"
                  >
                    <div className="text-xs font-medium text-slate-400">{d.shortName}</div>
                    <div className="text-sm font-semibold text-white mt-0.5">{d.name}</div>
                    <div className="mt-2 flex items-center gap-3 text-xs font-mono tabular-nums text-cyan-300">
                      <span>AQI {d.aqi}</span>
                      <span>Load {d.trafficCongestionPct}%</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      )}

      {/* Selected Building Inspector Drawer (only when user clicks a 3D building) */}
      {selectedBuilding && !interactiveHero && (
        <div className="absolute top-4 right-4 z-20 w-80 max-w-[calc(100vw-2rem)] rounded-xl bg-[#0B1120]/95 border border-white/15 p-4 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs text-cyan-400">
                {selectedDistrict?.name} · Level {selectedBuilding.level}
              </div>
              <h3 className="text-base font-semibold text-white mt-0.5">{selectedBuilding.name}</h3>
            </div>
            <button
              onClick={() => setSelectedBuildingId(null)}
              aria-label="Close inspector"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-slate-300 mt-2 leading-relaxed">{selectedBuilding.description}</p>

          <div className="mt-3 pt-3 border-t border-white/10 grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <div className="text-slate-400">Energy Draw</div>
              <div className="font-mono tabular-nums text-white font-medium mt-0.5">
                {selectedBuilding.energyMw} MW
              </div>
            </div>
            <div>
              <div className="text-slate-400">Generation</div>
              <div className="font-mono tabular-nums text-emerald-400 font-medium mt-0.5">
                {selectedBuilding.energyProducedMw} MW
              </div>
            </div>
            <div>
              <div className="text-slate-400">Efficiency</div>
              <div className="font-mono tabular-nums text-cyan-300 font-medium mt-0.5">
                {selectedBuilding.efficiencyPct}%
              </div>
            </div>
            <div>
              <div className="text-slate-400">Local AQI</div>
              <div className="font-mono tabular-nums text-white font-medium mt-0.5">
                {selectedBuilding.aqiLocal} ({selectedBuilding.status})
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <button
              onClick={() => upgradeBuilding(selectedBuilding.id)}
              className="flex-1 py-2 px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap"
            >
              Upgrade ({220 * selectedBuilding.level} cr)
            </button>
            <button
              onClick={() => setActivePage('development')}
              className="py-2 px-3 rounded-lg border border-white/15 hover:bg-white/10 text-slate-200 text-xs transition-colors inline-flex items-center gap-1 whitespace-nowrap"
            >
              Build <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock (Zero Mid-Screen Obstruction) */}
      {!interactiveHero && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(940px,94vw)] flex flex-col items-center pointer-events-none">
          <button
            onClick={() => setDockCollapsed((c) => !c)}
            className="pointer-events-auto mb-1.5 px-3 py-1 rounded-t-lg bg-[#0B1120]/95 border border-b-0 border-white/15 text-xs text-slate-300 hover:text-white inline-flex items-center gap-1.5 transition-colors"
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            {dockCollapsed ? 'Show Scene Controls' : 'Hide Controls'}
          </button>

          {!dockCollapsed && (
            <div className="pointer-events-auto w-full rounded-xl bg-[#0B1120]/95 border border-white/15 px-4 py-3 shadow-2xl flex flex-wrap items-center justify-between gap-3">
              {/* Time of Day */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-400 mr-1">Cycle</span>
                <div className="flex items-center bg-slate-900/90 border border-white/10 rounded-lg p-0.5">
                  {timeOptions.map((t) => {
                    const active = cityState?.controls.timePreset === t.id;
                    return (
                      <button
                        key={t.id}
                        onClick={() => updateControls({ timePreset: t.id })}
                        className={`px-2 py-1 rounded-md text-xs inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                          active ? 'bg-cyan-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {t.icon}
                        <span className="hidden sm:inline">{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Weather */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-400 mr-1">Weather</span>
                <div className="flex items-center bg-slate-900/90 border border-white/10 rounded-lg p-0.5">
                  {weatherOptions.map((w) => {
                    const active = cityState?.controls.weather === w.id;
                    return (
                      <button
                        key={w.id}
                        onClick={() => updateControls({ weather: w.id })}
                        className={`px-2 py-1 rounded-md text-xs inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                          active ? 'bg-blue-500 text-white font-medium' : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {w.icon}
                        <span className="hidden md:inline">{w.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Data Layer Overlay */}
              <div className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-slate-400" />
                <select
                  aria-label="3D Overlay Layer"
                  value={overlayMode}
                  onChange={(e) => setOverlayMode(e.target.value as CityOverlayMode)}
                  className="bg-slate-900 border border-white/15 rounded-lg px-2.5 py-1 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                >
                  {overlayOptions.map((o) => (
                    <option key={o.id} value={o.id}>
                      Layer: {o.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Camera Preset */}
              <div className="flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-slate-400" />
                <select
                  aria-label="Camera District Preset"
                  value={cameraPreset}
                  onChange={(e) => handleCameraPreset(e.target.value as CameraPreset)}
                  className="bg-slate-900 border border-white/15 rounded-lg px-2.5 py-1 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                >
                  {presetOptions.map((p) => (
                    <option key={p.id} value={p.id}>
                      View: {p.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* 2D Fallback Toggle */}
              <button
                onClick={() => updatePreferences({ lowPerformance2dMode: !preferences.lowPerformance2dMode })}
                className={`px-2.5 py-1 rounded-lg border text-xs inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  use2dFallback
                    ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                    : 'border-white/15 text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                {use2dFallback ? '3D Mode' : '2D Mode'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
