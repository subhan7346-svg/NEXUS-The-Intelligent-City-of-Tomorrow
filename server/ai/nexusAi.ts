import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { generateRuleBasedFallback, NexusAiResponse } from '../../src/simulation/localAi.ts';
import { CityState } from '../../src/types/city.ts';

function buildCityContextSummary(state: CityState): string {
  const districtLines = state.districts
    .map(
      (d) =>
        `- ${d.name}: Pop ${d.population.toLocaleString()}, Congestion ${d.trafficCongestionPct}% (${d.avgSpeedKmh} km/h), Energy Demand ${d.energyDemandMw} MW / Supply ${d.energySupplyMw} MW${d.powerOutage ? ' [POWER OUTAGE]' : ''}, AQI ${d.aqi}, CO2 ${d.co2TonsPerDay} t/day, Green ${d.greenCoveragePct}%`
    )
    .join('\n');

  const corridorLines = state.corridors
    .map(
      (c) =>
        `- ${c.name}: ${c.congestionPct}% congested (${c.vehicleCount}/${c.capacity} vehicles), ${c.avgSpeedKmh} km/h${c.incidentActive ? ' [INCIDENT]' : ''}, Alt: ${c.recommendedAltRoute}`
    )
    .join('\n');

  const incidentLines =
    state.incidents.length > 0
      ? state.incidents
          .map(
            (i) =>
              `- [${i.severity.toUpperCase()}] ${i.title} in ${i.districtId} (${i.status}, ETA ${i.etaMinutes}m, Unit ${i.assignedUnit})`
          )
          .join('\n')
      : '- None active';

  return `NEXUS Digital Twin Live Simulated Snapshot (Time: ${state.controls.timeOfDayHours.toFixed(1)}h, Weather: ${state.controls.weather}):
- Population: ${state.population.toLocaleString()} | City Performance Score: ${state.cityScore}/100
- Energy: Demand ${state.energy.totalDemandMw} MW, Supply ${state.energy.totalSupplyMw} MW (Solar ${state.energy.solarMw} MW, Wind ${state.energy.windMw} MW, Hydro/Storage ${state.energy.hydroStorageMw} MW, Thermal ${state.energy.gridThermalMw} MW), Renewable Share ${state.energy.renewableSharePct}%, Reserve ${state.energy.gridReservePct}%, Surge Test +${state.energy.demandSurgeTestPct}%, Smart Grid Balancing: ${state.energy.smartGridBalanced ? 'ON' : 'OFF'}
- Environment: City AQI ${state.environment.cityAqi}, CO2 ${state.environment.co2TonsPerDay} tons/day, Avg Temp ${state.environment.avgTemperatureC}°C, Noise ${state.environment.avgNoiseDb} dB, Water Quality ${state.environment.waterQualityIndex}%, Green Coverage ${state.environment.greenCoveragePct}%
- AI Traffic Signals: ${state.controls.aiTrafficSignals ? 'ON' : 'OFF'} | Traffic Multiplier: ${state.controls.trafficMultiplier}x
Districts:
${districtLines}
Road Corridors:
${corridorLines}
Active Emergencies:
${incidentLines}`;
}

export async function queryNexusAi(question: string, state: CityState): Promise<NexusAiResponse> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return generateRuleBasedFallback(question, state);
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const contextSummary = buildCityContextSummary(state);
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: question,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction:
          `You are NEXUS AI, the executive urban intelligence analyst for the NEXUS Smart City Digital Twin.\n` +
          `Always ground your answers strictly in the live simulated city telemetry below. Clearly note when projecting hypothetical scenarios (like +30% energy demand). Keep responses concise (3-5 crisp sentences), quantitative, and actionable. End with 2 short bullet recommendations prefixed with "- ".\n\n` +
          contextSummary,
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      return generateRuleBasedFallback(question, state);
    }

    const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);
    const recs = lines
      .filter((l) => l.startsWith('- ') || l.startsWith('* '))
      .map((l) => l.replace(/^[-*]\s+/, ''))
      .slice(0, 3);

    return {
      reply: rawText,
      source: 'gemini',
      recommendations: recs.length > 0 ? recs : ['Review district telemetry in Command Center for real-time updates.'],
    };
  } catch (err) {
    console.warn('Gemini API unavailable or errored, using analytical fallback:', err instanceof Error ? err.message : err);
    return generateRuleBasedFallback(question, state);
  }
}
