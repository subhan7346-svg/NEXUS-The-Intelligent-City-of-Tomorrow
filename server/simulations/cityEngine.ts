import { CitySimulationCore } from '../../src/simulation/engineCore.ts';
import {
  BuildingCategory,
  CityState,
  DistrictId,
  EmergencySeverity,
  EmergencyType,
  SimulationControls,
} from '../../src/types/city.ts';
import { loadCityState, saveCityState } from '../database/store.ts';

type Listener = (state: CityState) => void;

export class CitySimulationEngine {
  private core: CitySimulationCore;
  private listeners = new Set<Listener>();
  private intervalHandle: NodeJS.Timeout | null = null;
  private persistCounter = 0;

  constructor() {
    this.core = new CitySimulationCore(loadCityState());
  }

  public start(): void {
    if (this.intervalHandle) return;
    this.intervalHandle = setInterval(() => {
      this.step();
    }, 2000);
  }

  public stop(): void {
    if (this.intervalHandle) {
      clearInterval(this.intervalHandle);
      this.intervalHandle = null;
    }
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getState(): CityState {
    return this.core.getState();
  }

  private emit(): void {
    const state = this.core.getState();
    for (const listener of this.listeners) {
      listener(state);
    }
  }

  public step(): void {
    const state = this.core.step();
    this.persistCounter += 1;
    if (this.persistCounter >= 5) {
      this.persistCounter = 0;
      saveCityState(state);
    }
    this.emit();
  }

  public updateControls(partial: Partial<SimulationControls>): CityState {
    const state = this.core.updateControls(partial);
    saveCityState(state);
    this.emit();
    return state;
  }

  public toggleCorridorIncident(corridorId: string, active?: boolean): CityState {
    const state = this.core.toggleCorridorIncident(corridorId, active);
    saveCityState(state);
    this.emit();
    return state;
  }

  public toggleDistrictOutage(districtId: DistrictId, outage?: boolean): CityState {
    const state = this.core.toggleDistrictOutage(districtId, outage);
    saveCityState(state);
    this.emit();
    return state;
  }

  public dispatchEmergency(
    type: EmergencyType,
    districtId: DistrictId,
    severity: EmergencySeverity = 'moderate'
  ): CityState {
    const state = this.core.dispatchEmergency(type, districtId, severity);
    saveCityState(state);
    this.emit();
    return state;
  }

  public resolveIncident(incidentId: string): CityState {
    const state = this.core.resolveIncident(incidentId);
    saveCityState(state);
    this.emit();
    return state;
  }

  public buildStructure(category: BuildingCategory, districtId: DistrictId, customName?: string): CityState {
    const state = this.core.buildStructure(category, districtId, customName);
    saveCityState(state);
    this.emit();
    return state;
  }

  public upgradeBuilding(buildingId: string): CityState {
    const state = this.core.upgradeBuilding(buildingId);
    saveCityState(state);
    this.emit();
    return state;
  }

  public updateProfile(username: string, roleTitle: string): CityState {
    const state = this.core.updateProfile(username, roleTitle);
    saveCityState(state);
    this.emit();
    return state;
  }

  public resetSimulation(): CityState {
    const state = this.core.resetSimulation();
    saveCityState(state);
    this.emit();
    return state;
  }
}

export const cityEngine = new CitySimulationEngine();
