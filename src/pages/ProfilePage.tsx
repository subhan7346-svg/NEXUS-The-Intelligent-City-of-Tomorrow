import React, { useState } from 'react';
import { Award, CheckCircle2, RotateCcw, Save, Settings, User } from 'lucide-react';
import { useCity } from '../contexts/CityContext';

const AVATAR_SRC = '/src/assets/images/avatar_city_director_1795778452105.jpg';

export const ProfilePage: React.FC = () => {
  const { cityState, preferences, updatePreferences, updateProfile, resetSimulation } = useCity();
  const [username, setUsername] = useState(cityState?.profile.username ?? 'Elena Vance');
  const [roleTitle, setRoleTitle] = useState(cityState?.profile.roleTitle ?? 'Chief Urban Architect');
  const [imgFailed, setImgFailed] = useState(false);

  if (!cityState) return null;

  const { profile } = cityState;
  const xpPct = Math.min(100, Math.round((profile.xp / Math.max(1, profile.xpToNextLevel)) * 100));

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(username, roleTitle);
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-cyan-400">Operator Progression · LocalStorage Settings</p>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-white mt-1">
            Operator Profile & Achievements
          </h1>
        </div>
        <button
          onClick={resetSimulation}
          className="px-4 py-2 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-medium inline-flex items-center gap-1.5 transition-colors self-start md:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset City Simulation
        </button>
      </div>

      {/* Profile Header + Customize Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 rounded-xl bg-[#0B1120] border border-white/10 flex flex-col sm:flex-row gap-6 items-start">
          <div className="w-24 h-24 rounded-xl overflow-hidden bg-slate-800 border border-white/15 shrink-0 flex items-center justify-center">
            {imgFailed ? (
              <User className="w-10 h-10 text-cyan-300" />
            ) : (
              <img
                src={AVATAR_SRC}
                alt={profile.username}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            )}
          </div>

          <div className="flex-1 w-full">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-white">{profile.username}</h2>
                <p className="text-xs text-slate-400">
                  {profile.roleTitle} · Level {profile.level}
                </p>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-400">City Performance Score</div>
                <div className="font-mono tabular-nums text-xl font-semibold text-cyan-300">
                  {profile.cityScore}/100
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <div className="text-slate-400">Virtual Credits</div>
                <div className="font-mono tabular-nums text-base font-semibold text-white mt-0.5">
                  {profile.credits.toLocaleString()} CR
                </div>
              </div>
              <div>
                <div className="text-slate-400">Experience Points</div>
                <div className="font-mono tabular-nums text-base font-semibold text-emerald-400 mt-0.5">
                  {profile.xp} / {profile.xpToNextLevel} XP
                </div>
              </div>
              <div>
                <div className="text-slate-400">Completed Missions</div>
                <div className="font-mono tabular-nums text-base font-semibold text-white mt-0.5">
                  {profile.missions.filter((m) => m.completed).length} / {profile.missions.length}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full bg-cyan-400 transition-all" style={{ width: `${xpPct}%` }} />
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="mt-5 pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                aria-label="Operator Name"
                placeholder="Operator Name"
                className="bg-slate-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
              />
              <input
                type="text"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                aria-label="Role Title"
                placeholder="Role Title"
                className="bg-slate-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Save className="w-3.5 h-3.5" /> Save Profile
              </button>
            </form>
          </div>
        </div>

        {/* LocalStorage System Preferences */}
        <div className="p-6 rounded-xl bg-[#0B1120] border border-white/10 space-y-4">
          <div className="flex items-center gap-2 text-white font-semibold">
            <Settings className="w-4 h-4 text-cyan-400" />
            Display & Simulation Preferences
          </div>
          <p className="text-xs text-slate-400">Saved automatically to browser LocalStorage.</p>

          <label className="flex items-center justify-between text-xs text-slate-200 py-1.5 cursor-pointer">
            <span>Low-Performance 2D Fallback Mode</span>
            <input
              type="checkbox"
              checked={preferences.lowPerformance2dMode}
              onChange={(e) => updatePreferences({ lowPerformance2dMode: e.target.checked })}
              className="accent-cyan-400"
            />
          </label>

          <label className="flex items-center justify-between text-xs text-slate-200 py-1.5 cursor-pointer">
            <span>Reduced Motion Mode</span>
            <input
              type="checkbox"
              checked={preferences.reducedMotion}
              onChange={(e) => updatePreferences({ reducedMotion: e.target.checked })}
              className="accent-cyan-400"
            />
          </label>

          <div className="flex items-center justify-between text-xs text-slate-200 py-1.5">
            <span>Temperature Unit</span>
            <div className="flex items-center bg-slate-900 border border-white/10 rounded-lg p-0.5">
              <button
                onClick={() => updatePreferences({ temperatureUnit: 'C' })}
                className={`px-2.5 py-1 rounded ${
                  preferences.temperatureUnit === 'C' ? 'bg-cyan-500 text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                °C
              </button>
              <button
                onClick={() => updatePreferences({ temperatureUnit: 'F' })}
                className={`px-2.5 py-1 rounded ${
                  preferences.temperatureUnit === 'F' ? 'bg-cyan-500 text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                °F
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Achievements & Activity History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl bg-[#0B1120] border border-white/10 space-y-4">
          <div className="flex items-center gap-2 text-white font-semibold">
            <Award className="w-4 h-4 text-amber-400" />
            Development Achievements
          </div>
          <div className="space-y-3">
            {profile.achievements.map((ach) => (
              <div
                key={ach.id}
                className={`p-3.5 rounded-lg border ${
                  ach.unlocked
                    ? 'bg-emerald-500/10 border-emerald-500/30'
                    : 'bg-slate-900/50 border-white/10 opacity-70'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">{ach.title}</span>
                  <span className={ach.unlocked ? 'text-emerald-400 inline-flex items-center gap-1' : 'text-slate-400'}>
                    {ach.unlocked && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {ach.unlocked ? 'Unlocked' : 'Locked'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">{ach.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 rounded-xl bg-[#0B1120] border border-white/10 space-y-4">
          <h2 className="font-display text-base font-semibold text-white">Recent Activity History</h2>
          <div className="max-h-80 overflow-y-auto divide-y divide-white/5 pr-1">
            {profile.activityHistory.map((act) => (
              <div key={act.id} className="py-3 flex items-start justify-between gap-4 text-xs">
                <div>
                  <div className="font-medium text-white">{act.action}</div>
                  <div className="text-slate-400 mt-0.5">{act.detail}</div>
                </div>
                <span className="font-mono tabular-nums text-slate-500 shrink-0">
                  {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
