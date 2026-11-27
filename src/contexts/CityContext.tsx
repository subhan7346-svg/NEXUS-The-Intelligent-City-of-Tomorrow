import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { cityApi, isStandaloneMode } from '../services/api';
import { localTwin } from '../services/localTwin';
import {
  AiChatMessage,
  BuildingCategory,
  CityOverlayMode,
  CityState,
  DistrictId,
  EmergencySeverity,
  EmergencyType,
  SimulationControls,
  UserPreferences,
} from '../types/city';

export type AppPageId =
  | 'home'
  | 'city3d'
  | 'traffic'
  | 'energy'
  | 'environment'
  | 'emergency'
  | 'ai'
  | 'analytics'
  | 'development'
  | 'map'
  | 'profile';

const PREFS_KEY = 'nexus_user_preferences_v1';

const DEFAULT_PREFERENCES: UserPreferences = {
  lowPerformance2dMode: false,
  reducedMotion: false,
  autoCycleDayNight: false,
  temperatureUnit: 'C',
  overlayMode: 'standard',
};

function loadPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_PREFERENCES;
}

interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'error';
}

interface CityContextValue {
  cityState: CityState | null;
  loading: boolean;
  error: string | null;
  activePage: AppPageId;
  setActivePage: (page: AppPageId) => void;
  selectedDistrictId: DistrictId | null;
  setSelectedDistrictId: (id: DistrictId | null) => void;
  selectedBuildingId: string | null;
  setSelectedBuildingId: (id: string | null) => void;
  preferences: UserPreferences;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  overlayMode: CityOverlayMode;
  setOverlayMode: (mode: CityOverlayMode) => void;
  chatMessages: AiChatMessage[];
  aiLoading: boolean;
  sendAiMessage: (text: string) => Promise<void>;
  updateControls: (controls: Partial<SimulationControls>) => Promise<void>;
  toggleCorridorIncident: (corridorId: string, active?: boolean) => Promise<void>;
  toggleDistrictOutage: (districtId: DistrictId, outage?: boolean) => Promise<void>;
  dispatchEmergency: (type: EmergencyType, districtId: DistrictId, severity: EmergencySeverity) => Promise<void>;
  resolveIncident: (incidentId: string) => Promise<void>;
  buildStructure: (category: BuildingCategory, districtId: DistrictId, name?: string) => Promise<void>;
  upgradeBuilding: (buildingId: string) => Promise<void>;
  updateProfile: (username: string, roleTitle: string) => Promise<void>;
  resetSimulation: () => Promise<void>;
  retryFetch: () => Promise<void>;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
}

const CityContext = createContext<CityContextValue | null>(null);

export const CityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cityState, setCityState] = useState<CityState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<AppPageId>('home');
  const [selectedDistrictId, setSelectedDistrictId] = useState<DistrictId | null>(null);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences>(loadPreferences);
  const [aiLoading, setAiLoading] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [standalone, setStandalone] = useState(false);
  const [chatMessages, setChatMessages] = useState<AiChatMessage[]>([
    {
      id: 'ai-welcome',
      role: 'assistant',
      content:
        'NEXUS AI Urban Intelligence is connected to the live digital twin simulation. Ask about traffic corridors, district pollution, energy demand surges, or emergency readiness.',
      timestamp: new Date().toISOString(),
      recommendations: [
        'Check Central Spine East for commuter congestion.',
        'Monitor Industrial & Waterworks AQI levels.',
      ],
    },
  ]);

  const wsRef = useRef<WebSocket | null>(null);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const fetchInitialState = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await cityApi.getState();
      setCityState(data);
      setStandalone(isStandaloneMode());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to initialize NEXUS simulation');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInitialState();
  }, [fetchInitialState]);

  useEffect(() => {
    if (loading) return;

    if (standalone || isStandaloneMode()) {
      const interval = window.setInterval(() => {
        setCityState(localTwin.step());
      }, 2000);
      return () => clearInterval(interval);
    }

    let reconnectTimer: number | null = null;
    let unmounted = false;

    const connectWs = () => {
      if (unmounted || isStandaloneMode()) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg?.type === 'state' && msg.payload) {
            setCityState(msg.payload as CityState);
          }
        } catch {
          // ignore malformed frames
        }
      };

      ws.onclose = () => {
        if (!unmounted && !isStandaloneMode()) {
          reconnectTimer = window.setTimeout(connectWs, 3000);
        }
      };
    };

    connectWs();
    return () => {
      unmounted = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [loading, standalone]);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const setOverlayMode = useCallback(
    (mode: CityOverlayMode) => {
      updatePreferences({ overlayMode: mode });
    },
    [updatePreferences]
  );

  const runAction = useCallback(
    async (fn: () => Promise<CityState>, successText?: string) => {
      try {
        const next = await fn();
        setCityState(next);
        if (successText) pushToast(successText, 'success');
      } catch (err) {
        pushToast(err instanceof Error ? err.message : 'Action failed', 'error');
      }
    },
    [pushToast]
  );

  const updateControls = useCallback(
    (controls: Partial<SimulationControls>) => runAction(() => cityApi.updateControls(controls)),
    [runAction]
  );

  const toggleCorridorIncident = useCallback(
    (corridorId: string, active?: boolean) =>
      runAction(
        () => cityApi.toggleCorridorIncident(corridorId, active),
        active === false ? 'Traffic corridor cleared' : 'Traffic simulation updated'
      ),
    [runAction]
  );

  const toggleDistrictOutage = useCallback(
    (districtId: DistrictId, outage?: boolean) =>
      runAction(
        () => cityApi.toggleDistrictOutage(districtId, outage),
        outage === false ? 'Power restored to district' : 'Grid state updated'
      ),
    [runAction]
  );

  const dispatchEmergency = useCallback(
    (type: EmergencyType, districtId: DistrictId, severity: EmergencySeverity) =>
      runAction(() => cityApi.dispatchEmergency(type, districtId, severity), 'Emergency unit dispatched'),
    [runAction]
  );

  const resolveIncident = useCallback(
    (incidentId: string) =>
      runAction(() => cityApi.resolveIncident(incidentId), 'Emergency resolved (+85 XP, +120 credits)'),
    [runAction]
  );

  const buildStructure = useCallback(
    (category: BuildingCategory, districtId: DistrictId, name?: string) =>
      runAction(() => cityApi.buildStructure(category, districtId, name), 'Structure deployed to 3D city'),
    [runAction]
  );

  const upgradeBuilding = useCallback(
    (buildingId: string) =>
      runAction(() => cityApi.upgradeBuilding(buildingId), 'Infrastructure upgraded (+90 XP)'),
    [runAction]
  );

  const updateProfile = useCallback(
    (username: string, roleTitle: string) =>
      runAction(() => cityApi.updateProfile(username, roleTitle), 'Operator profile saved'),
    [runAction]
  );

  const resetSimulation = useCallback(
    () => runAction(() => cityApi.resetSimulation(), 'Simulation reset to baseline'),
    [runAction]
  );

  const sendAiMessage = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    setChatMessages((prev) => [...prev, userMsg]);
    setAiLoading(true);
    try {
      const res = await cityApi.askAi(trimmed);
      const aiMsg: AiChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        source: res.source,
        recommendations: res.recommendations,
        timestamp: new Date().toISOString(),
      };
      setChatMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      const errMsg: AiChatMessage = {
        id: `e-${Date.now()}`,
        role: 'assistant',
        content: err instanceof Error ? err.message : 'Unable to reach NEXUS AI service.',
        timestamp: new Date().toISOString(),
      };
      setChatMessages((prev) => [...prev, errMsg]);
    } finally {
      setAiLoading(false);
    }
  }, []);

  return (
    <CityContext.Provider
      value={{
        cityState,
        loading,
        error,
        activePage,
        setActivePage,
        selectedDistrictId,
        setSelectedDistrictId,
        selectedBuildingId,
        setSelectedBuildingId,
        preferences,
        updatePreferences,
        overlayMode: preferences.overlayMode,
        setOverlayMode,
        chatMessages,
        aiLoading,
        sendAiMessage,
        updateControls,
        toggleCorridorIncident,
        toggleDistrictOutage,
        dispatchEmergency,
        resolveIncident,
        buildStructure,
        upgradeBuilding,
        updateProfile,
        resetSimulation,
        retryFetch: fetchInitialState,
        toasts,
        dismissToast,
      }}
    >
      {children}
    </CityContext.Provider>
  );
};

export function useCity(): CityContextValue {
  const ctx = useContext(CityContext);
  if (!ctx) throw new Error('useCity must be used inside CityProvider');
  return ctx;
}
