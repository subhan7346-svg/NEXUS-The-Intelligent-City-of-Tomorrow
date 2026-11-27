import {
  AiChatMessage,
  BuildingCategory,
  CityState,
  DistrictId,
  EmergencySeverity,
  EmergencyType,
  SimulationControls,
} from '../types/city';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const cityApi = {
  getState: () => requestJson<CityState>('/api/city/state'),
  updateControls: (controls: Partial<SimulationControls>) =>
    requestJson<CityState>('/api/city/simulation/controls', {
      method: 'POST',
      body: JSON.stringify(controls),
    }),
  toggleCorridorIncident: (corridorId: string, active?: boolean) =>
    requestJson<CityState>('/api/city/traffic/incident', {
      method: 'POST',
      body: JSON.stringify({ corridorId, active }),
    }),
  toggleDistrictOutage: (districtId: DistrictId, outage?: boolean) =>
    requestJson<CityState>('/api/city/energy/outage', {
      method: 'POST',
      body: JSON.stringify({ districtId, outage }),
    }),
  dispatchEmergency: (type: EmergencyType, districtId: DistrictId, severity: EmergencySeverity) =>
    requestJson<CityState>('/api/city/emergency/dispatch', {
      method: 'POST',
      body: JSON.stringify({ type, districtId, severity }),
    }),
  resolveIncident: (incidentId: string) =>
    requestJson<CityState>('/api/city/emergency/resolve', {
      method: 'POST',
      body: JSON.stringify({ incidentId }),
    }),
  buildStructure: (category: BuildingCategory, districtId: DistrictId, name?: string) =>
    requestJson<CityState>('/api/city/develop/build', {
      method: 'POST',
      body: JSON.stringify({ category, districtId, name }),
    }),
  upgradeBuilding: (buildingId: string) =>
    requestJson<CityState>('/api/city/develop/upgrade', {
      method: 'POST',
      body: JSON.stringify({ buildingId }),
    }),
  updateProfile: (username: string, roleTitle: string) =>
    requestJson<CityState>('/api/city/profile', {
      method: 'POST',
      body: JSON.stringify({ username, roleTitle }),
    }),
  resetSimulation: () =>
    requestJson<CityState>('/api/city/reset', {
      method: 'POST',
    }),
  askAi: (message: string) =>
    requestJson<{ reply: string; source: AiChatMessage['source']; recommendations: string[] }>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
};
