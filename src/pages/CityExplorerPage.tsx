import React from 'react';
import { CityViewport } from '../components/three/CityViewport';
import { useCity } from '../contexts/CityContext';

export const CityExplorerPage: React.FC = () => {
  const { cityState, updateControls } = useCity();

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      {/* Compact Command Strip */}
      <div className="px-6 py-3 bg-[#080D1A] border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg font-semibold text-white">
            Interactive 3D City Digital Twin
          </h1>
          <p className="text-xs text-slate-400">
            Click any structure to inspect telemetry or upgrade · Drag to orbit · Scroll to zoom · Simulated Data
          </p>
        </div>

        {cityState && (
          <div className="flex flex-wrap items-center gap-5 text-xs">
            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={cityState.controls.autoCycleTime}
                onChange={(e) => updateControls({ autoCycleTime: e.target.checked })}
                className="accent-cyan-500 rounded"
              />
              Auto Day/Night Cycle
            </label>
            <div className="font-mono tabular-nums text-slate-300">
              Time: {Math.floor(cityState.controls.timeOfDayHours).toString().padStart(2, '0')}:
              {Math.round((cityState.controls.timeOfDayHours % 1) * 60)
                .toString()
                .padStart(2, '0')}
            </div>
            <div className="font-mono tabular-nums text-cyan-300">
              Score {cityState.cityScore}/100
            </div>
          </div>
        )}
      </div>

      {/* Unobstructed 3D Viewport */}
      <div className="flex-1 min-h-0">
        <CityViewport heightClass="h-full" />
      </div>
    </div>
  );
};
