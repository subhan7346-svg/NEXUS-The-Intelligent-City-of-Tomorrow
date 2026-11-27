export type DistrictId =
  | 'commercial'
  | 'residential'
  | 'industrial'
  | 'energy'
  | 'healthcare'
  | 'transport';

export type WeatherCondition = 'clear' | 'rain' | 'fog' | 'storm';
export type TimeOfDayPreset = 'dawn' | 'midday' | 'dusk' | 'night';
export type CityOverlayMode = 'standard' | 'traffic' | 'energy' | 'environment' | 'emergency';

export type BuildingCategory =
  | 'skyscraper'
  | 'residential_tower'
  | 'industrial_plant'
  | 'solar_array'
  | 'wind_turbine'
  | 'hospital'
  | 'transit_hub'
  | 'park'
  | 'water_plant'
  | 'substation'
  | 'smart_clinic';

export interface BuildingRecord {
  id: string;
  name: string;
  districtId: DistrictId;
  category: BuildingCategory;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  level: number;
  energyMw: number;
  energyProducedMw: number;
  occupancyPct: number;
  efficiencyPct: number;
  aqiLocal: number;
  status: 'nominal' | 'warning' | 'outage' | 'alert';
  isUserBuilt?: boolean;
  description: string;
}

export interface DistrictMetrics {
  id: DistrictId;
  name: string;
  shortName: string;
  color: string;
  centerX: number;
  centerZ: number;
  population: number;
  trafficCongestionPct: number;
  avgSpeedKmh: number;
  energyDemandMw: number;
  energySupplyMw: number;
  aqi: number;
  co2TonsPerDay: number;
  noiseDb: number;
  temperatureC: number;
  waterQualityPct: number;
  greenCoveragePct: number;
  powerOutage: boolean;
  buildingCount: number;
}

export interface RoadCorridor {
  id: string;
  name: string;
  fromDistrict: DistrictId;
  toDistrict: DistrictId;
  axis: 'x' | 'z';
  coord: number;
  vehicleCount: number;
  capacity: number;
  congestionPct: number;
  avgSpeedKmh: number;
  incidentActive: boolean;
  signalAiOptimized: boolean;
  recommendedAltRoute: string;
}

export type EmergencyType = 'fire' | 'medical' | 'traffic_accident' | 'grid_fault';
export type EmergencySeverity = 'low' | 'moderate' | 'high' | 'critical';

export interface EmergencyIncident {
  id: string;
  title: string;
  type: EmergencyType;
  severity: EmergencySeverity;
  districtId: DistrictId;
  x: number;
  z: number;
  status: 'active' | 'responding' | 'contained' | 'resolved';
  assignedUnit: string;
  etaMinutes: number;
  responseTimeMinutes: number;
  createdAt: string;
  description: string;
}

export interface EnergyOverview {
  totalDemandMw: number;
  totalSupplyMw: number;
  solarMw: number;
  windMw: number;
  hydroStorageMw: number;
  gridThermalMw: number;
  renewableSharePct: number;
  gridReservePct: number;
  demandSurgeTestPct: number;
  smartGridBalanced: boolean;
}

export interface EnvironmentOverview {
  cityAqi: number;
  co2TonsPerDay: number;
  avgTemperatureC: number;
  avgNoiseDb: number;
  waterQualityIndex: number;
  greenCoveragePct: number;
  heatIslandDeltaC: number;
}

export interface EmergencyReadiness {
  activeCount: number;
  availableFireUnits: number;
  totalFireUnits: number;
  availableAmbulances: number;
  totalAmbulances: number;
  hospitalBedOccupancyPct: number;
  avgResponseMinutes: number;
}

export interface SimulationControls {
  timeOfDayHours: number; // 0 - 24
  timePreset: TimeOfDayPreset;
  weather: WeatherCondition;
  trafficMultiplier: number; // 0.5 - 2.0
  aiTrafficSignals: boolean;
  smartGridBalancing: boolean;
  demandSurgePct: number; // 0 - 60
  autoCycleTime: boolean;
  simulationSpeed: number; // 1 or 2
}

export interface MissionRecord {
  id: string;
  title: string;
  description: string;
  targetType: 'build_green' | 'build_renewable' | 'optimize_traffic' | 'resolve_emergency' | 'upgrade_district';
  progress: number;
  target: number;
  rewardCredits: number;
  rewardXp: number;
  completed: boolean;
}

export interface AchievementRecord {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  unlockedAt?: string;
}

export interface ActivityEntry {
  id: string;
  timestamp: string;
  action: string;
  detail: string;
  category: 'traffic' | 'energy' | 'emergency' | 'development' | 'ai' | 'system';
  xpDelta?: number;
  creditsDelta?: number;
}

export interface UserProfile {
  username: string;
  roleTitle: string;
  level: number;
  xp: number;
  xpToNextLevel: number;
  credits: number;
  cityScore: number;
  missions: MissionRecord[];
  achievements: AchievementRecord[];
  activityHistory: ActivityEntry[];
}

export interface AnalyticsPoint {
  label: string;
  population: number;
  trafficLoad: number;
  aiOptimizedTrafficLoad: number;
  energyDemandMw: number;
  renewableMw: number;
  aqi: number;
  co2Index: number;
  responseMinutes: number;
}

export interface CityState {
  isSimulated: true;
  tickCount: number;
  lastUpdated: string;
  population: number;
  cityScore: number;
  controls: SimulationControls;
  districts: DistrictMetrics[];
  buildings: BuildingRecord[];
  corridors: RoadCorridor[];
  incidents: EmergencyIncident[];
  energy: EnergyOverview;
  environment: EnvironmentOverview;
  emergencyReadiness: EmergencyReadiness;
  analyticsSeries: AnalyticsPoint[];
  profile: UserProfile;
}

export interface BuildBlueprint {
  category: BuildingCategory;
  name: string;
  costCredits: number;
  xpReward: number;
  height: number;
  width: number;
  depth: number;
  energyMw: number;
  energyProducedMw: number;
  populationDelta: number;
  aqiDelta: number;
  description: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  source?: 'gemini' | 'analytical_fallback';
  recommendations?: string[];
}

export interface UserPreferences {
  lowPerformance2dMode: boolean;
  reducedMotion: boolean;
  autoCycleDayNight: boolean;
  temperatureUnit: 'C' | 'F';
  overlayMode: CityOverlayMode;
}

export const BUILD_BLUEPRINTS: BuildBlueprint[] = [
  {
    category: 'residential_tower',
    name: 'Eco-Residential Spire',
    costCredits: 450,
    xpReward: 120,
    height: 16,
    width: 4.5,
    depth: 4.5,
    energyMw: 14,
    energyProducedMw: 2,
    populationDelta: 4200,
    aqiDelta: 1,
    description: 'High-density smart housing block with integrated rooftop micro-solar.',
  },
  {
    category: 'solar_array',
    name: 'Photovoltaic Grid Array',
    costCredits: 380,
    xpReward: 110,
    height: 2.2,
    width: 6,
    depth: 6,
    energyMw: 1,
    energyProducedMw: 38,
    populationDelta: 0,
    aqiDelta: -2,
    description: 'High-efficiency dual-axis solar collectors feeding the district microgrid.',
  },
  {
    category: 'wind_turbine',
    name: 'Vertical Aero Turbine',
    costCredits: 520,
    xpReward: 140,
    height: 18,
    width: 3.5,
    depth: 3.5,
    energyMw: 1,
    energyProducedMw: 46,
    populationDelta: 0,
    aqiDelta: -2,
    description: 'Low-noise urban vertical wind generator effective across storm cycles.',
  },
  {
    category: 'park',
    name: 'Bio-Canopy Civic Park',
    costCredits: 260,
    xpReward: 95,
    height: 2.6,
    width: 6,
    depth: 6,
    energyMw: 2,
    energyProducedMw: 0,
    populationDelta: 0,
    aqiDelta: -6,
    description: 'Carbon-sequestering urban forest reducing local AQI and heat-island delta.',
  },
  {
    category: 'smart_clinic',
    name: 'Autonomous Med-Hub',
    costCredits: 600,
    xpReward: 160,
    height: 10,
    width: 5.5,
    depth: 5.5,
    energyMw: 18,
    energyProducedMw: 0,
    populationDelta: 400,
    aqiDelta: 0,
    description: 'Rapid-triage smart clinic boosting district emergency response speed.',
  },
  {
    category: 'transit_hub',
    name: 'Maglev Intermodal Node',
    costCredits: 680,
    xpReward: 180,
    height: 8.5,
    width: 6,
    depth: 5,
    energyMw: 22,
    energyProducedMw: 0,
    populationDelta: 800,
    aqiDelta: -3,
    description: 'Autonomous shuttle interchange reducing road congestion across corridors.',
  },
];
