import { Router, Request, Response } from 'express';
import {
  BuildingCategory,
  DistrictId,
  EmergencySeverity,
  EmergencyType,
  SimulationControls,
} from '../../src/types/city.ts';
import { queryNexusAi } from '../ai/nexusAi.ts';
import { cityEngine } from '../simulations/cityEngine.ts';

const VALID_DISTRICTS: DistrictId[] = [
  'commercial',
  'residential',
  'industrial',
  'energy',
  'healthcare',
  'transport',
];

const VALID_CATEGORIES: BuildingCategory[] = [
  'skyscraper',
  'residential_tower',
  'industrial_plant',
  'solar_array',
  'wind_turbine',
  'hospital',
  'transit_hub',
  'park',
  'water_plant',
  'substation',
  'smart_clinic',
];

const VALID_EMERGENCY_TYPES: EmergencyType[] = ['fire', 'medical', 'traffic_accident', 'grid_fault'];
const VALID_SEVERITIES: EmergencySeverity[] = ['low', 'moderate', 'high', 'critical'];

export function createApiRouter(): Router {
  const router = Router();

  router.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', simulated: true, timestamp: new Date().toISOString() });
  });

  router.get('/city/state', (_req: Request, res: Response) => {
    res.json(cityEngine.getState());
  });

  router.get('/analytics/history', (_req: Request, res: Response) => {
    const state = cityEngine.getState();
    res.json({
      isSimulated: true,
      series: state.analyticsSeries,
      districts: state.districts,
      energy: state.energy,
      environment: state.environment,
    });
  });

  router.post('/city/simulation/controls', (req: Request, res: Response) => {
    try {
      const body = req.body as Partial<SimulationControls>;
      const updated = cityEngine.updateControls(body);
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid controls payload' });
    }
  });

  router.post('/city/traffic/incident', (req: Request, res: Response) => {
    try {
      const { corridorId, active } = req.body as { corridorId?: string; active?: boolean };
      if (!corridorId || typeof corridorId !== 'string') {
        res.status(400).json({ error: 'corridorId is required' });
        return;
      }
      const updated = cityEngine.toggleCorridorIncident(corridorId, active);
      res.json(updated);
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Failed to update corridor' });
    }
  });

  router.post('/city/energy/outage', (req: Request, res: Response) => {
    try {
      const { districtId, outage } = req.body as { districtId?: DistrictId; outage?: boolean };
      if (!districtId || !VALID_DISTRICTS.includes(districtId)) {
        res.status(400).json({ error: 'Valid districtId is required' });
        return;
      }
      const updated = cityEngine.toggleDistrictOutage(districtId, outage);
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to toggle outage' });
    }
  });

  router.post('/city/emergency/dispatch', (req: Request, res: Response) => {
    try {
      const { type, districtId, severity } = req.body as {
        type?: EmergencyType;
        districtId?: DistrictId;
        severity?: EmergencySeverity;
      };
      if (!type || !VALID_EMERGENCY_TYPES.includes(type)) {
        res.status(400).json({ error: 'Valid emergency type is required' });
        return;
      }
      if (!districtId || !VALID_DISTRICTS.includes(districtId)) {
        res.status(400).json({ error: 'Valid districtId is required' });
        return;
      }
      const safeSeverity = severity && VALID_SEVERITIES.includes(severity) ? severity : 'moderate';
      const updated = cityEngine.dispatchEmergency(type, districtId, safeSeverity);
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to dispatch emergency' });
    }
  });

  router.post('/city/emergency/resolve', (req: Request, res: Response) => {
    try {
      const { incidentId } = req.body as { incidentId?: string };
      if (!incidentId || typeof incidentId !== 'string') {
        res.status(400).json({ error: 'incidentId is required' });
        return;
      }
      const updated = cityEngine.resolveIncident(incidentId);
      res.json(updated);
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Failed to resolve incident' });
    }
  });

  router.post('/city/develop/build', (req: Request, res: Response) => {
    try {
      const { category, districtId, name } = req.body as {
        category?: BuildingCategory;
        districtId?: DistrictId;
        name?: string;
      };
      if (!category || !VALID_CATEGORIES.includes(category)) {
        res.status(400).json({ error: 'Valid building category is required' });
        return;
      }
      if (!districtId || !VALID_DISTRICTS.includes(districtId)) {
        res.status(400).json({ error: 'Valid districtId is required' });
        return;
      }
      const updated = cityEngine.buildStructure(category, districtId, name);
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to construct building' });
    }
  });

  router.post('/city/develop/upgrade', (req: Request, res: Response) => {
    try {
      const { buildingId } = req.body as { buildingId?: string };
      if (!buildingId || typeof buildingId !== 'string') {
        res.status(400).json({ error: 'buildingId is required' });
        return;
      }
      const updated = cityEngine.upgradeBuilding(buildingId);
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to upgrade building' });
    }
  });

  router.post('/city/profile', (req: Request, res: Response) => {
    try {
      const { username, roleTitle } = req.body as { username?: string; roleTitle?: string };
      const updated = cityEngine.updateProfile(username ?? '', roleTitle ?? '');
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to update profile' });
    }
  });

  router.post('/city/reset', (_req: Request, res: Response) => {
    const updated = cityEngine.resetSimulation();
    res.json(updated);
  });

  router.post('/ai/chat', async (req: Request, res: Response) => {
    try {
      const { message } = req.body as { message?: string };
      if (!message || typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'A non-empty message is required' });
        return;
      }
      const state = cityEngine.getState();
      const result = await queryNexusAi(message.trim().slice(0, 600), state);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'AI assistant error' });
    }
  });

  return router;
}
