import fs from 'fs';
import path from 'path';
import { createInitialCityState } from '../../src/simulation/seedData.ts';
import { CityState } from '../../src/types/city.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'nexus-city.json');

export function loadCityState(): CityState {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as CityState;
      if (parsed && Array.isArray(parsed.districts) && Array.isArray(parsed.buildings)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not load persisted city state, seeding fresh state:', err);
  }
  const initial = createInitialCityState();
  saveCityState(initial);
  return initial;
}

export function saveCityState(state: CityState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch (err) {
    console.error('Failed to persist city state:', err);
  }
}
