import {
  ActivityEntry,
  BUILD_BLUEPRINTS,
  BuildingCategory,
  BuildingRecord,
  CityState,
  DistrictId,
  EmergencyIncident,
  EmergencySeverity,
  EmergencyType,
  SimulationControls,
  TimeOfDayPreset,
} from '../../src/types/city.ts';
import { createInitialCityState, loadCityState, saveCityState } from '../database/store.ts';

type Listener = (state: CityState) => void;

const PRESET_HOURS: Record<TimeOfDayPreset, number> = {
  dawn: 6.5,
  midday: 13.0,
  dusk: 19.2,
  night: 23.0,
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function getPresetFromHours(h: number): TimeOfDayPreset {
  if (h >= 5 && h < 9) return 'dawn';
  if (h >= 9 && h < 17.5) return 'midday';
  if (h >= 17.5 && h < 21) return 'dusk';
  return 'night';
}

export class CitySimulationEngine {
  private state: CityState;
  private listeners = new Set<Listener>();
  private intervalHandle: NodeJS.Timeout | null = null;
  private persistCounter = 0;

  constructor() {
    this.state = loadCityState();
    this.recomputeMetrics();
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
    return this.state;
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  private addActivity(
    action: string,
    detail: string,
    category: ActivityEntry['category'],
    xpDelta = 0,
    creditsDelta = 0
  ): void {
    const entry: ActivityEntry = {
      id: `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      action,
      detail,
      category,
      xpDelta: xpDelta || undefined,
      creditsDelta: creditsDelta || undefined,
    };
    this.state.profile.activityHistory = [entry, ...this.state.profile.activityHistory].slice(0, 24);
  }

  private grantReward(xp: number, credits: number): void {
    const p = this.state.profile;
    p.credits = Math.max(0, p.credits + credits);
    p.xp += xp;
    while (p.xp >= p.xpToNextLevel) {
      p.xp -= p.xpToNextLevel;
      p.level += 1;
      p.xpToNextLevel = Math.round(p.xpToNextLevel * 1.25);
      p.credits += 300;
      this.addActivity(
        `Promoted to Level ${p.level}`,
        'Earned 300 bonus urban development credits.',
        'system',
        0,
        300
      );
    }
  }

  private updateMissions(
    targetType: 'build_green' | 'build_renewable' | 'optimize_traffic' | 'resolve_emergency' | 'upgrade_district'
  ): void {
    for (const m of this.state.profile.missions) {
      if (!m.completed && m.targetType === targetType) {
        m.progress = Math.min(m.target, m.progress + 1);
        if (m.progress >= m.target) {
          m.completed = true;
          this.grantReward(m.rewardXp, m.rewardCredits);
          this.addActivity(
            `Mission Completed: ${m.title}`,
            `Awarded +${m.rewardCredits} credits and +${m.rewardXp} XP.`,
            'development',
            m.rewardXp,
            m.rewardCredits
          );
        }
      }
    }
  }

  private unlockAchievement(id: string): void {
    const ach = this.state.profile.achievements.find((a) => a.id === id);
    if (ach && !ach.unlocked) {
      ach.unlocked = true;
      ach.unlockedAt = new Date().toISOString();
      this.addActivity(`Achievement Unlocked: ${ach.title}`, ach.description, 'system', 100, 150);
      this.grantReward(100, 150);
    }
  }

  public step(): void {
    this.state.tickCount += 1;
    this.state.lastUpdated = new Date().toISOString();

    if (this.state.controls.autoCycleTime) {
      const nextHour = (this.state.controls.timeOfDayHours + 0.25 * this.state.controls.simulationSpeed) % 24;
      this.state.controls.timeOfDayHours = Number(nextHour.toFixed(2));
      this.state.controls.timePreset = getPresetFromHours(nextHour);
    }

    // Advance active emergency ETA slightly
    for (const inc of this.state.incidents) {
      if (inc.status === 'active') {
        inc.status = 'responding';
      } else if (inc.status === 'responding') {
        inc.etaMinutes = Math.max(0.2, Number((inc.etaMinutes - 0.25).toFixed(1)));
        if (inc.etaMinutes <= 0.3) {
          inc.status = 'contained';
        }
      }
    }

    this.recomputeMetrics();

    this.persistCounter += 1;
    if (this.persistCounter >= 5) {
      this.persistCounter = 0;
      saveCityState(this.state);
    }
    this.emit();
  }

  /**
   * Recomputes all city telemetry coherently from controls, buildings, corridors, and incidents.
   */
  public recomputeMetrics(): void {
    const { controls, buildings, corridors, incidents, districts } = this.state;
    const hour = controls.timeOfDayHours;

    // Solar factor peaks around 13:00 (0 at night)
    const daylightRaw = Math.sin(((hour - 6) / 12) * Math.PI);
    const solarBase = hour >= 6 && hour <= 18 ? Math.max(0.05, daylightRaw) : 0.04;
    const weatherSolarMult =
      controls.weather === 'clear'
        ? 1.0
        : controls.weather === 'fog'
          ? 0.62
          : controls.weather === 'rain'
            ? 0.45
            : 0.28;
    const solarFactor = solarBase * weatherSolarMult;

    // Wind factor increases during rain/storm
    const windFactor =
      controls.weather === 'storm'
        ? 1.42
        : controls.weather === 'rain'
          ? 1.18
          : controls.weather === 'fog'
            ? 0.85
            : 1.0;

    // Traffic weather multiplier
    const weatherTrafficSlowdown =
      controls.weather === 'storm'
        ? 1.28
        : controls.weather === 'rain'
          ? 1.16
          : controls.weather === 'fog'
            ? 1.12
            : 1.0;

    // Subtle deterministic oscillation so live telemetry breathes organically without contradicting state
    const wave = Math.sin(this.state.tickCount * 0.45) * 0.03;

    // Rush hour wave (peaks 9am and 6pm)
    const rushMorning = Math.exp(-Math.pow((hour - 9) / 2.2, 2));
    const rushEvening = Math.exp(-Math.pow((hour - 18) / 2.4, 2));
    const timeTrafficFactor = 0.72 + (rushMorning + rushEvening) * 0.42;

    const aiSignalRelief = controls.aiTrafficSignals ? 0.76 : 1.0;
    const surgeFactor = 1 + controls.demandSurgePct / 100;

    // Update road corridors
    for (const cor of corridors) {
      cor.signalAiOptimized = controls.aiTrafficSignals;
      const corridorIncidents = incidents.filter(
        (inc) =>
          inc.status !== 'resolved' &&
          (inc.districtId === cor.fromDistrict || inc.districtId === cor.toDistrict) &&
          inc.type === 'traffic_accident'
      ).length;

      const incidentPenalty = cor.incidentActive ? 1.45 : corridorIncidents > 0 ? 1.22 : 1.0;
      const baseUtil =
        (cor.id.includes('spine-east') ? 0.68 : cor.id.includes('waterfront') ? 0.58 : 0.46) *
        controls.trafficMultiplier *
        timeTrafficFactor *
        weatherTrafficSlowdown *
        aiSignalRelief *
        incidentPenalty *
        (1 + wave);

      const congestion = clamp(Math.round(baseUtil * 100), 8, 98);
      cor.congestionPct = congestion;
      cor.vehicleCount = Math.round((congestion / 100) * cor.capacity);
      cor.avgSpeedKmh = clamp(Math.round(72 * (1 - congestion / 122)), 11, 68);
    }

    // Aggregate district metrics from buildings + corridors + incidents
    let totalPop = 0;
    let totalDemand = 0;
    let totalSolar = 0;
    let totalWind = 0;
    let totalOtherSupply = 0;

    for (const d of districts) {
      const dBuildings = buildings.filter((b) => b.districtId === d.id);
      d.buildingCount = dBuildings.length;

      const dIncidents = incidents.filter((i) => i.districtId === d.id && i.status !== 'resolved');
      const dCorridors = corridors.filter((c) => c.fromDistrict === d.id || c.toDistrict === d.id);

      const avgCorCongestion =
        dCorridors.length > 0
          ? dCorridors.reduce((s, c) => s + c.congestionPct, 0) / dCorridors.length
          : 35;

      // Population boost from user-built residential/transit/clinics
      const basePopMap: Record<DistrictId, number> = {
        commercial: 68500,
        residential: 148000,
        energy: 14200,
        healthcare: 26400,
        transport: 34800,
        industrial: 21600,
      };
      let addedPop = 0;
      let parkCount = 0;
      let transitBonus = 0;
      let dDemand = 0;
      let dSupply = 0;

      for (const b of dBuildings) {
        if (b.isUserBuilt) {
          if (b.category === 'residential_tower') addedPop += 4200 * b.level;
          if (b.category === 'transit_hub') addedPop += 800 * b.level;
          if (b.category === 'smart_clinic') addedPop += 400 * b.level;
        }
        if (b.category === 'park') parkCount += b.level;
        if (b.category === 'transit_hub') transitBonus += 4 * b.level;

        const bDemand = b.energyMw * surgeFactor * (d.powerOutage ? 0.35 : 1.0);
        let bSupply = b.energyProducedMw;
        if (b.category === 'solar_array') {
          bSupply = Math.round(b.energyProducedMw * solarFactor);
        } else if (b.category === 'wind_turbine') {
          bSupply = Math.round(b.energyProducedMw * windFactor);
        }

        if (b.category === 'solar_array') totalSolar += bSupply;
        else if (b.category === 'wind_turbine') totalWind += bSupply;
        else totalOtherSupply += bSupply;

        dDemand += bDemand;
        dSupply += bSupply;

        b.status = d.powerOutage
          ? 'outage'
          : dIncidents.some((i) => Math.hypot(i.x - b.x, i.z - b.z) < 12)
            ? 'alert'
            : b.efficiencyPct < 80
              ? 'warning'
              : 'nominal';
      }

      d.population = basePopMap[d.id] + addedPop;
      totalPop += d.population;

      d.energyDemandMw = Math.round(dDemand * (1 + wave * 0.5));
      d.energySupplyMw = Math.round(d.powerOutage ? dSupply * 0.15 : dSupply);
      totalDemand += d.energyDemandMw;

      const congestion = clamp(
        Math.round(avgCorCongestion - transitBonus + (d.powerOutage ? 14 : 0)),
        10,
        96
      );
      d.trafficCongestionPct = congestion;
      d.avgSpeedKmh = clamp(Math.round(68 * (1 - congestion / 120)), 12, 65);

      const baseGreen: Record<DistrictId, number> = {
        commercial: 18,
        residential: 34,
        energy: 46,
        healthcare: 39,
        transport: 16,
        industrial: 12,
      };
      d.greenCoveragePct = clamp(baseGreen[d.id] + parkCount * 4, 8, 72);

      const fireCount = dIncidents.filter((i) => i.type === 'fire').length;
      const baseAqi: Record<DistrictId, number> = {
        commercial: 46,
        residential: 32,
        energy: 20,
        healthcare: 27,
        transport: 52,
        industrial: 74,
      };
      const weatherAqiCleanse = controls.weather === 'rain' ? -8 : controls.weather === 'storm' ? -11 : controls.weather === 'fog' ? 9 : 0;
      d.aqi = clamp(
        Math.round(
          baseAqi[d.id] +
            congestion * 0.24 -
            d.greenCoveragePct * 0.25 +
            fireCount * 28 +
            weatherAqiCleanse
        ),
        14,
        195
      );
      d.co2TonsPerDay = Math.round(d.energyDemandMw * 0.42 + congestion * 1.45 - d.greenCoveragePct * 0.8 + fireCount * 45);
      d.noiseDb = clamp(Math.round(42 + congestion * 0.42 + (d.id === 'industrial' ? 14 : 0)), 38, 92);

      const baseTemp = hour >= 11 && hour <= 16 ? 25.2 : hour >= 6 && hour < 11 ? 21.8 : 19.4;
      const weatherTempDelta = controls.weather === 'rain' ? -2.4 : controls.weather === 'storm' ? -3.1 : 0;
      d.temperatureC = Number(
        (baseTemp + weatherTempDelta + (100 - d.greenCoveragePct) * 0.028 + fireCount * 1.4).toFixed(1)
      );
      d.waterQualityPct = clamp(Math.round(97 - (d.id === 'industrial' ? 9 : 2) - fireCount * 4), 74, 99);
    }

    // Energy totals (include hydro base storage + thermal dispatchable reserve)
    const hydroStorageMw = controls.smartGridBalancing ? 235 : 185;
    const renewableTotal = totalSolar + totalWind + hydroStorageMw;
    const deficit = Math.max(0, totalDemand - renewableTotal);
    const thermalBaseline = controls.smartGridBalancing
      ? Math.max(120, Math.round(deficit * 1.18 + 90))
      : Math.max(260, Math.round(deficit * 1.35 + 180));
    const totalSupply = renewableTotal + thermalBaseline + totalOtherSupply * 0.25;
    const renewableSharePct = clamp(Math.round((renewableTotal / Math.max(1, totalSupply)) * 100), 18, 96);
    const gridReservePct = Math.round(((totalSupply - totalDemand) / Math.max(1, totalSupply)) * 100);

    this.state.energy = {
      totalDemandMw: Math.round(totalDemand),
      totalSupplyMw: Math.round(totalSupply),
      solarMw: Math.round(totalSolar),
      windMw: Math.round(totalWind),
      hydroStorageMw,
      gridThermalMw: Math.round(thermalBaseline),
      renewableSharePct,
      gridReservePct,
      demandSurgeTestPct: controls.demandSurgePct,
      smartGridBalanced: controls.smartGridBalancing,
    };

    if (renewableSharePct >= 65) {
      this.unlockAchievement('ach-zero-grid');
    }

    // Environment summary
    const avgAqi = Math.round(districts.reduce((s, d) => s + d.aqi, 0) / districts.length);
    const totalCo2 = districts.reduce((s, d) => s + d.co2TonsPerDay, 0);
    const avgTemp = Number((districts.reduce((s, d) => s + d.temperatureC, 0) / districts.length).toFixed(1));
    const avgNoise = Math.round(districts.reduce((s, d) => s + d.noiseDb, 0) / districts.length);
    const avgWater = Math.round(districts.reduce((s, d) => s + d.waterQualityPct, 0) / districts.length);
    const avgGreen = Math.round(districts.reduce((s, d) => s + d.greenCoveragePct, 0) / districts.length);

    this.state.environment = {
      cityAqi: avgAqi,
      co2TonsPerDay: totalCo2,
      avgTemperatureC: avgTemp,
      avgNoiseDb: avgNoise,
      waterQualityIndex: avgWater,
      greenCoveragePct: avgGreen,
      heatIslandDeltaC: Number(Math.max(0.4, 2.8 - avgGreen * 0.035).toFixed(1)),
    };

    // Emergency readiness
    const activeIncidents = incidents.filter((i) => i.status !== 'resolved');
    const activeFire = activeIncidents.filter((i) => i.type === 'fire').length;
    const activeMed = activeIncidents.filter((i) => i.type === 'medical' || i.type === 'traffic_accident').length;
    const avgCongestion = districts.reduce((s, d) => s + d.trafficCongestionPct, 0) / districts.length;
    const avgResponse = Number((2.8 + (avgCongestion / 100) * 2.6 + activeIncidents.length * 0.35).toFixed(1));

    this.state.emergencyReadiness = {
      activeCount: activeIncidents.length,
      availableFireUnits: Math.max(1, 12 - activeFire * 2),
      totalFireUnits: 12,
      availableAmbulances: Math.max(2, 18 - activeMed * 2),
      totalAmbulances: 18,
      hospitalBedOccupancyPct: clamp(68 + activeMed * 4 + (controls.weather === 'storm' ? 5 : 0), 50, 96),
      avgResponseMinutes: avgResponse,
    };

    this.state.population = totalPop;

    // Coherent City Performance Score (0 - 100)
    const trafficScore = clamp(100 - avgCongestion, 20, 100);
    const envScore = clamp(100 - avgAqi * 0.75, 20, 100);
    const energyScore = gridReservePct >= 10 ? 94 : gridReservePct >= 0 ? 74 : 45;
    const emergencyScore = clamp(100 - activeIncidents.length * 8, 35, 100);
    const score = Math.round(
      trafficScore * 0.25 + envScore * 0.25 + energyScore * 0.25 + emergencyScore * 0.25
    );
    this.state.cityScore = score;
    this.state.profile.cityScore = score;
  }

  public updateControls(partial: Partial<SimulationControls>): CityState {
    const next = { ...this.state.controls, ...partial };
    if (partial.timePreset && partial.timeOfDayHours === undefined) {
      next.timeOfDayHours = PRESET_HOURS[partial.timePreset];
    } else if (partial.timeOfDayHours !== undefined) {
      next.timeOfDayHours = clamp(partial.timeOfDayHours, 0, 23.99);
      next.timePreset = getPresetFromHours(next.timeOfDayHours);
    }
    if (partial.trafficMultiplier !== undefined) {
      next.trafficMultiplier = clamp(partial.trafficMultiplier, 0.5, 2.0);
    }
    if (partial.demandSurgePct !== undefined) {
      next.demandSurgePct = clamp(partial.demandSurgePct, 0, 60);
    }
    this.state.controls = next;
    this.recomputeMetrics();
    saveCityState(this.state);
    this.emit();
    return this.state;
  }

  public toggleCorridorIncident(corridorId: string, active?: boolean): CityState {
    const cor = this.state.corridors.find((c) => c.id === corridorId);
    if (!cor) throw new Error('Corridor not found');
    cor.incidentActive = active !== undefined ? active : !cor.incidentActive;
    this.addActivity(
      cor.incidentActive ? `Traffic Bottleneck Simulated` : `Corridor Cleared`,
      `${cor.name} ${cor.incidentActive ? 'experiencing simulated congestion event' : 'restored to normal flow'}.`,
      'traffic',
      cor.incidentActive ? 10 : 25
    );
    if (!cor.incidentActive) {
      this.grantReward(25, 40);
      this.updateMissions('optimize_traffic');
    }
    this.recomputeMetrics();
    saveCityState(this.state);
    this.emit();
    return this.state;
  }

  public toggleDistrictOutage(districtId: DistrictId, outage?: boolean): CityState {
    const dist = this.state.districts.find((d) => d.id === districtId);
    if (!dist) throw new Error('District not found');
    dist.powerOutage = outage !== undefined ? outage : !dist.powerOutage;
    this.addActivity(
      dist.powerOutage ? `Grid Outage Simulated: ${dist.name}` : `Grid Restored: ${dist.name}`,
      dist.powerOutage
        ? 'Backup microgrid isolation engaged; load shedding active.'
        : 'Substation synchronization complete; full power restored.',
      'energy',
      dist.powerOutage ? 10 : 35
    );
    if (!dist.powerOutage) {
      this.grantReward(35, 50);
    }
    this.recomputeMetrics();
    saveCityState(this.state);
    this.emit();
    return this.state;
  }

  public dispatchEmergency(
    type: EmergencyType,
    districtId: DistrictId,
    severity: EmergencySeverity = 'moderate'
  ): CityState {
    const dist = this.state.districts.find((d) => d.id === districtId);
    if (!dist) throw new Error('District not found');

    const titleMap: Record<EmergencyType, string> = {
      fire: `Thermal Fire Alert — ${dist.shortName}`,
      medical: `Priority Medical Dispatch — ${dist.shortName}`,
      traffic_accident: `Multi-Vehicle Collision — ${dist.shortName}`,
      grid_fault: `Transformer Arc Fault — ${dist.shortName}`,
    };

    const unitMap: Record<EmergencyType, string> = {
      fire: `Aero-Fire Squad F-${Math.floor(1 + Math.random() * 9)}`,
      medical: `Med-Drone Rescue M-${Math.floor(10 + Math.random() * 8)}`,
      traffic_accident: `Autonomous Traffic Unit T-${Math.floor(1 + Math.random() * 9)}`,
      grid_fault: `Grid Engineering Crew G-${Math.floor(1 + Math.random() * 6)}`,
    };

    const jitterX = (Math.random() - 0.5) * 14;
    const jitterZ = (Math.random() - 0.5) * 14;
    const newInc: EmergencyIncident = {
      id: `inc-${Date.now()}`,
      title: titleMap[type],
      type,
      severity,
      districtId,
      x: Number((dist.centerX + jitterX).toFixed(1)),
      z: Number((dist.centerZ + jitterZ).toFixed(1)),
      status: 'active',
      assignedUnit: unitMap[type],
      etaMinutes: Number((2.2 + dist.trafficCongestionPct * 0.04).toFixed(1)),
      responseTimeMinutes: Number((2.6 + dist.trafficCongestionPct * 0.045).toFixed(1)),
      createdAt: new Date().toISOString(),
      description: `Simulated ${severity} ${type.replace('_', ' ')} incident dispatched in ${dist.name}.`,
    };

    this.state.incidents = [newInc, ...this.state.incidents].slice(0, 12);
    this.addActivity(`Emergency Triggered: ${newInc.title}`, `Dispatched ${newInc.assignedUnit}.`, 'emergency', 15);
    this.recomputeMetrics();
    saveCityState(this.state);
    this.emit();
    return this.state;
  }

  public resolveIncident(incidentId: string): CityState {
    const inc = this.state.incidents.find((i) => i.id === incidentId);
    if (!inc) throw new Error('Incident not found');
    inc.status = 'resolved';
    this.state.incidents = this.state.incidents.filter((i) => i.id !== incidentId);
    this.grantReward(85, 120);
    this.updateMissions('resolve_emergency');
    this.unlockAchievement('ach-crisis-commander');
    this.addActivity(`Emergency Resolved`, `${inc.title} cleared by ${inc.assignedUnit}.`, 'emergency', 85, 120);
    this.recomputeMetrics();
    saveCityState(this.state);
    this.emit();
    return this.state;
  }

  public buildStructure(category: BuildingCategory, districtId: DistrictId, customName?: string): CityState {
    const blueprint = BUILD_BLUEPRINTS.find((b) => b.category === category);
    if (!blueprint) throw new Error('Unknown building blueprint');
    const dist = this.state.districts.find((d) => d.id === districtId);
    if (!dist) throw new Error('District not found');

    if (this.state.profile.credits < blueprint.costCredits) {
      throw new Error(`Insufficient virtual credits. Required: ${blueprint.costCredits}, Available: ${this.state.profile.credits}`);
    }

    // Find open non-overlapping coordinate inside the district sector
    const existing = this.state.buildings.filter((b) => b.districtId === districtId);
    let chosenX = dist.centerX;
    let chosenZ = dist.centerZ;
    let found = false;

    const offsets = [-11, -5.5, 0, 5.5, 11];
    for (const ox of offsets) {
      for (const oz of offsets) {
        const cx = dist.centerX + ox;
        const cz = dist.centerZ + oz;
        const collides = existing.some((b) => Math.abs(b.x - cx) < 5.2 && Math.abs(b.z - cz) < 5.2);
        if (!collides) {
          chosenX = cx;
          chosenZ = cz;
          found = true;
          break;
        }
      }
      if (found) break;
    }

    if (!found) {
      chosenX = dist.centerX + (Math.random() - 0.5) * 18;
      chosenZ = dist.centerZ + (Math.random() - 0.5) * 18;
    }

    const newBuilding: BuildingRecord = {
      id: `b-user-${Date.now()}`,
      name: customName?.trim() || `${blueprint.name} #${existing.length + 1}`,
      districtId,
      category,
      x: Number(chosenX.toFixed(1)),
      z: Number(chosenZ.toFixed(1)),
      width: blueprint.width,
      depth: blueprint.depth,
      height: blueprint.height,
      level: 1,
      energyMw: blueprint.energyMw,
      energyProducedMw: blueprint.energyProducedMw,
      occupancyPct: 85,
      efficiencyPct: 92,
      aqiLocal: dist.aqi,
      status: 'nominal',
      isUserBuilt: true,
      description: blueprint.description,
    };

    this.state.buildings.push(newBuilding);
    this.state.profile.credits -= blueprint.costCredits;
    this.grantReward(blueprint.xpReward, 0);

    if (category === 'park') this.updateMissions('build_green');
    if (category === 'solar_array' || category === 'wind_turbine') this.updateMissions('build_renewable');
    this.unlockAchievement('ach-first-build');

    this.addActivity(
      `Constructed ${newBuilding.name}`,
      `Placed in ${dist.name} (-${blueprint.costCredits} credits).`,
      'development',
      blueprint.xpReward,
      -blueprint.costCredits
    );

    this.recomputeMetrics();
    saveCityState(this.state);
    this.emit();
    return this.state;
  }

  public upgradeBuilding(buildingId: string): CityState {
    const building = this.state.buildings.find((b) => b.id === buildingId);
    if (!building) throw new Error('Building not found');
    const upgradeCost = 220 * building.level;
    if (this.state.profile.credits < upgradeCost) {
      throw new Error(`Insufficient credits for upgrade (${upgradeCost} needed).`);
    }

    this.state.profile.credits -= upgradeCost;
    building.level += 1;
    building.height = Number((building.height * 1.12).toFixed(1));
    building.efficiencyPct = Math.min(99, building.efficiencyPct + 3);
    if (building.energyProducedMw > 0) {
      building.energyProducedMw = Math.round(building.energyProducedMw * 1.25);
    } else {
      building.energyMw = Math.max(1, Math.round(building.energyMw * 0.92));
    }

    this.grantReward(90, 0);
    this.updateMissions('upgrade_district');
    this.addActivity(
      `Upgraded ${building.name} to Lv.${building.level}`,
      `Efficiency boosted to ${building.efficiencyPct}% (-${upgradeCost} credits).`,
      'development',
      90,
      -upgradeCost
    );

    this.recomputeMetrics();
    saveCityState(this.state);
    this.emit();
    return this.state;
  }

  public updateProfile(username: string, roleTitle: string): CityState {
    if (username.trim()) this.state.profile.username = username.trim().slice(0, 40);
    if (roleTitle.trim()) this.state.profile.roleTitle = roleTitle.trim().slice(0, 50);
    this.addActivity('Operator Profile Updated', `Profile configured for ${this.state.profile.username}.`, 'system');
    saveCityState(this.state);
    this.emit();
    return this.state;
  }

  public resetSimulation(): CityState {
    this.state = createInitialCityState();
    this.recomputeMetrics();
    saveCityState(this.state);
    this.emit();
    return this.state;
  }
}

export const cityEngine = new CitySimulationEngine();
