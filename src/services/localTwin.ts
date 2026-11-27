import { CitySimulationCore } from '../simulation/engineCore';
import { generateRuleBasedFallback } from '../simulation/localAi';
import { createInitialCityState } from '../simulation/seedData';
import {
  AiChatMessage,
  BuildingCategory,
  CityState,
  DistrictId,
  EmergencySeverity,
  EmergencyType,
  SimulationControls,
} from '../types/city';

const LOCAL_STATE_KEY = 'nexus_standalone_city_state_v1';

function loadBrowserState(): CityState {
  try {
    const raw = localStorage.getItem(LOCAL_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CityState;
      if (parsed && Array.isArray(parsed.districts) && Array.isArray(parsed.buildings)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return createInitialCityState();
}

function saveBrowserState(state: CityState): void {
  try {
    localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

class LocalTwinService {
  private core: CitySimulationCore;

  constructor() {
    this.core = new CitySimulationCore(loadBrowserState());
  }

  private commit(): CityState {
    const state = this.core.getState();
    saveBrowserState(state);
    return { ...state };
  }

  public getState(): CityState {
    return this.commit();
  }

  public step(): CityState {
    this.core.step();
    return this.commit();
  }

  public updateControls(controls: Partial<SimulationControls>): CityState {
    this.core.updateControls(controls);
    return this.commit();
  }

  public toggleCorridorIncident(corridorId: string, active?: boolean): CityState {
    this.core.toggleCorridorIncident(corridorId, active);
    return this.commit();
  }

  public toggleDistrictOutage(districtId: DistrictId, outage?: boolean): CityState {
    this.core.toggleDistrictOutage(districtId, outage);
    return this.commit();
  }

  public dispatchEmergency(type: EmergencyType, districtId: DistrictId, severity: EmergencySeverity): CityState {
    this.core.dispatchEmergency(type, districtId, severity);
    return this.commit();
  }

  public resolveIncident(incidentId: string): CityState {
    this.core.resolveIncident(incidentId);
    return this.commit();
  }

  public buildStructure(category: BuildingCategory, districtId: DistrictId, name?: string): CityState {
    this.core.buildStructure(category, districtId, name);
    return this.commit();
  }

  public upgradeBuilding(buildingId: string): CityState {
    this.core.upgradeBuilding(buildingId);
    return this.commit();
  }

  public updateProfile(username: string, roleTitle: string): CityState {
    this.core.updateProfile(username, roleTitle);
    return this.commit();
  }

  public resetSimulation(): CityState {
    this.core.resetSimulation();
    return this.commit();
  }

  public askAi(message: string): { reply: string; source: AiChatMessage['source']; recommendations: string[] } {
    return generateRuleBasedFallback(message, this.core.getState());
  }
}

export const localTwin = new LocalTwinService();
