import {
  AiChatMessage,
  BuildingCategory,
  CityState,
  DistrictId,
  EmergencySeverity,
  EmergencyType,
  SimulationControls,
} from '../types/city';
import { localTwin } from './localTwin';

let standaloneMode = false;

export function isStandaloneMode(): boolean {
  return standaloneMode;
}

class BackendUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackendUnavailableError';
  }
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  if (standaloneMode) {
    throw new BackendUnavailableError('Standalone mode active');
  }

  let res: Response;
  try {
    res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    standaloneMode = true;
    throw new BackendUnavailableError('Backend unreachable');
  }

  const contentType = res.headers.get('content-type') || '';
  const rawText = await res.text();

  // If static hosting (e.g. Vercel) returns HTML/plain-text 404 ("The page could not be found"),
  // switch seamlessly to the built-in browser simulation engine instead of crashing JSON.parse.
  if (!contentType.includes('application/json')) {
    standaloneMode = true;
    throw new BackendUnavailableError('Static deployment detected (no JSON API backend)');
  }

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    standaloneMode = true;
    throw new BackendUnavailableError('Malformed non-JSON API response');
  }

  if (!res.ok) {
    throw new Error((data?.error as string) || `Request failed (${res.status})`);
  }

  return data as T;
}

async function withFallback<T>(apiCall: () => Promise<T>, fallbackCall: () => T): Promise<T> {
  try {
    return await apiCall();
  } catch (err) {
    if (err instanceof BackendUnavailableError) {
      return fallbackCall();
    }
    throw err;
  }
}

export const cityApi = {
  getState: () =>
    withFallback(
      () => requestJson<CityState>('/api/city/state'),
      () => localTwin.getState()
    ),
  updateControls: (controls: Partial<SimulationControls>) =>
    withFallback(
      () =>
        requestJson<CityState>('/api/city/simulation/controls', {
          method: 'POST',
          body: JSON.stringify(controls),
        }),
      () => localTwin.updateControls(controls)
    ),
  toggleCorridorIncident: (corridorId: string, active?: boolean) =>
    withFallback(
      () =>
        requestJson<CityState>('/api/city/traffic/incident', {
          method: 'POST',
          body: JSON.stringify({ corridorId, active }),
        }),
      () => localTwin.toggleCorridorIncident(corridorId, active)
    ),
  toggleDistrictOutage: (districtId: DistrictId, outage?: boolean) =>
    withFallback(
      () =>
        requestJson<CityState>('/api/city/energy/outage', {
          method: 'POST',
          body: JSON.stringify({ districtId, outage }),
        }),
      () => localTwin.toggleDistrictOutage(districtId, outage)
    ),
  dispatchEmergency: (type: EmergencyType, districtId: DistrictId, severity: EmergencySeverity) =>
    withFallback(
      () =>
        requestJson<CityState>('/api/city/emergency/dispatch', {
          method: 'POST',
          body: JSON.stringify({ type, districtId, severity }),
        }),
      () => localTwin.dispatchEmergency(type, districtId, severity)
    ),
  resolveIncident: (incidentId: string) =>
    withFallback(
      () =>
        requestJson<CityState>('/api/city/emergency/resolve', {
          method: 'POST',
          body: JSON.stringify({ incidentId }),
        }),
      () => localTwin.resolveIncident(incidentId)
    ),
  buildStructure: (category: BuildingCategory, districtId: DistrictId, name?: string) =>
    withFallback(
      () =>
        requestJson<CityState>('/api/city/develop/build', {
          method: 'POST',
          body: JSON.stringify({ category, districtId, name }),
        }),
      () => localTwin.buildStructure(category, districtId, name)
    ),
  upgradeBuilding: (buildingId: string) =>
    withFallback(
      () =>
        requestJson<CityState>('/api/city/develop/upgrade', {
          method: 'POST',
          body: JSON.stringify({ buildingId }),
        }),
      () => localTwin.upgradeBuilding(buildingId)
    ),
  updateProfile: (username: string, roleTitle: string) =>
    withFallback(
      () =>
        requestJson<CityState>('/api/city/profile', {
          method: 'POST',
          body: JSON.stringify({ username, roleTitle }),
        }),
      () => localTwin.updateProfile(username, roleTitle)
    ),
  resetSimulation: () =>
    withFallback(
      () =>
        requestJson<CityState>('/api/city/reset', {
          method: 'POST',
        }),
      () => localTwin.resetSimulation()
    ),
  askAi: (message: string) =>
    withFallback(
      () =>
        requestJson<{ reply: string; source: AiChatMessage['source']; recommendations: string[] }>(
          '/api/ai/chat',
          {
            method: 'POST',
            body: JSON.stringify({ message }),
          }
        ),
      () => localTwin.askAi(message)
    ),
};
