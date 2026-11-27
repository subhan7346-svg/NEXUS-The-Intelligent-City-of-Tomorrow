import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { CityState } from '../../src/types/city.ts';

export interface NexusAiResponse {
  reply: string;
  source: 'gemini' | 'analytical_fallback';
  recommendations: string[];
}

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
          .map((i) => `- [${i.severity.toUpperCase()}] ${i.title} in ${i.districtId} (${i.status}, ETA ${i.etaMinutes}m, Unit ${i.assignedUnit})`)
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

function generateRuleBasedFallback(question: string, state: CityState): NexusAiResponse {
  const q = question.toLowerCase();
  const sortedByPollution = [...state.districts].sort((a, b) => b.aqi - a.aqi);
  const worstPolluted = sortedByPollution[0];
  const sortedByCongestion = [...state.corridors].sort((a, b) => b.congestionPct - a.congestionPct);
  const busiestCorridor = sortedByCongestion[0];
  const congestedCorridors = state.corridors.filter((c) => c.congestionPct >= 50);

  const recommendations: string[] = [];

  if (q.includes('30%') || (q.includes('energy') && (q.includes('increase') || q.includes('surge')))) {
    const currentDemand = state.energy.totalDemandMw;
    const surgeDemand = Math.round(currentDemand * 1.3);
    const reserveAfter = state.energy.totalSupplyMw - surgeDemand;
    const deficit = reserveAfter < 0 ? Math.abs(reserveAfter) : 0;

    recommendations.push(
      deficit > 0
        ? `Deploy ${Math.ceil(deficit / 45)} additional Wind or Solar units in Green Energy Hub to cover the ${deficit} MW shortfall.`
        : 'Maintain Smart Grid Balancing to keep peak reserve above 10%.'
    );
    recommendations.push('Activate peak-shaving battery discharge in NEXUS Grid Substation.');

    return {
      source: 'analytical_fallback',
      recommendations,
      reply:
        `Simulated +30% Energy Demand Projection:\n` +
        `Current load is ${currentDemand} MW against ${state.energy.totalSupplyMw} MW total capacity (${state.energy.renewableSharePct}% renewable). ` +
        `A 30% demand increase raises load to ${surgeDemand} MW, leaving a net grid margin of ${reserveAfter >= 0 ? `+${reserveAfter} MW` : `${reserveAfter} MW (deficit)`}. ` +
        (deficit > 0
          ? `Without additional thermal dispatch or new renewable builds, Industrial and Commercial sectors risk voltage brownouts.`
          : `Existing storage and thermal reserve can absorb the surge, though renewable share would drop temporarily.`),
    };
  }

  if (q.includes('traffic') || q.includes('road') || q.includes('congest')) {
    if (!state.controls.aiTrafficSignals) {
      recommendations.push('Enable AI Traffic Signals to reduce corridor congestion by ~24%.');
    }
    if (busiestCorridor.incidentActive) {
      recommendations.push(`Clear active bottleneck on ${busiestCorridor.name} and route via ${busiestCorridor.recommendedAltRoute}.`);
    } else {
      recommendations.push(`Divert commuter flow from ${busiestCorridor.name} toward ${busiestCorridor.recommendedAltRoute}.`);
    }

    const listStr =
      congestedCorridors.length > 0
        ? congestedCorridors.map((c) => `${c.name} (${c.congestionPct}%, ${c.avgSpeedKmh} km/h)`).join('; ')
        : `No corridors exceed 50% congestion right now; highest is ${busiestCorridor.name} at ${busiestCorridor.congestionPct}%.`;

    return {
      source: 'analytical_fallback',
      recommendations,
      reply:
        `Current Simulated Traffic Analysis:\n` +
        `AI Signal Optimization is ${state.controls.aiTrafficSignals ? 'active' : 'disabled'} under ${state.controls.weather} weather. ` +
        `Highest load corridor: ${busiestCorridor.name} at ${busiestCorridor.congestionPct}% congestion (${busiestCorridor.avgSpeedKmh} km/h). ` +
        `Corridor status: ${listStr}`,
    };
  }

  if (q.includes('pollut') || q.includes('aqi') || q.includes('co2') || q.includes('air') || q.includes('reduce')) {
    recommendations.push(`Construct Bio-Canopy Civic Parks in ${worstPolluted.name} (currently ${worstPolluted.greenCoveragePct}% green cover).`);
    recommendations.push('Expand renewable generation in Green Energy Hub to offset thermal baseload CO2.');
    if (!state.controls.aiTrafficSignals) {
      recommendations.push('Enable AI Traffic Signals to cut idling emissions along Central Spine East.');
    }

    return {
      source: 'analytical_fallback',
      recommendations,
      reply:
        `Environmental Telemetry Summary:\n` +
        `Citywide simulated AQI is ${state.environment.cityAqi} with ${state.environment.co2TonsPerDay} tons/day CO2 and ${state.environment.greenCoveragePct}% green coverage. ` +
        `${worstPolluted.name} records the highest pollution at AQI ${worstPolluted.aqi} (${worstPolluted.co2TonsPerDay} t/day CO2, ${worstPolluted.noiseDb} dB noise), ` +
        `whereas ${sortedByPollution[sortedByPollution.length - 1].name} is cleanest at AQI ${sortedByPollution[sortedByPollution.length - 1].aqi}.`,
    };
  }

  if (q.includes('electric') || q.includes('energy') || q.includes('power') || q.includes('grid') || q.includes('solar')) {
    const outageDistricts = state.districts.filter((d) => d.powerOutage);
    recommendations.push(
      outageDistricts.length > 0
        ? `Restore substation feed in ${outageDistricts.map((d) => d.name).join(', ')}.`
        : 'Grid reserve is healthy; consider adding a Photovoltaic Grid Array to push renewables above 70%.'
    );
    return {
      source: 'analytical_fallback',
      recommendations,
      reply:
        `Smart Grid Consumption Report:\n` +
        `Total simulated demand is ${state.energy.totalDemandMw} MW against ${state.energy.totalSupplyMw} MW supply (${state.energy.gridReservePct}% reserve). ` +
        `Generation mix: Solar ${state.energy.solarMw} MW, Wind ${state.energy.windMw} MW, Hydro/Storage ${state.energy.hydroStorageMw} MW, Thermal ${state.energy.gridThermalMw} MW (${state.energy.renewableSharePct}% renewable).` +
        (outageDistricts.length > 0 ? ` Active outage in: ${outageDistricts.map((d) => d.name).join(', ')}.` : ''),
    };
  }

  if (q.includes('emergen') || q.includes('fire') || q.includes('hospital') || q.includes('alert')) {
    recommendations.push('Keep West Meridian Ave uncongested to preserve sub-4-minute EMS transit.');
    return {
      source: 'analytical_fallback',
      recommendations,
      reply:
        `Emergency Readiness Brief:\n` +
        `${state.emergencyReadiness.activeCount} active simulated incident(s). ` +
        `Fire units available: ${state.emergencyReadiness.availableFireUnits}/${state.emergencyReadiness.totalFireUnits}, ` +
        `Ambulances: ${state.emergencyReadiness.availableAmbulances}/${state.emergencyReadiness.totalAmbulances}, ` +
        `Hospital bed occupancy: ${state.emergencyReadiness.hospitalBedOccupancyPct}%, Avg response time: ${state.emergencyReadiness.avgResponseMinutes} min.`,
    };
  }

  recommendations.push(`Monitor ${busiestCorridor.name} (${busiestCorridor.congestionPct}% load) and ${worstPolluted.name} (AQI ${worstPolluted.aqi}).`);
  recommendations.push(`Current City Performance Score is ${state.cityScore}/100 with ${state.energy.renewableSharePct}% renewable share.`);

  return {
    source: 'analytical_fallback',
    recommendations,
    reply:
      `NEXUS City Status Overview (Simulated Digital Twin):\n` +
      `Population: ${state.population.toLocaleString()} · City Score: ${state.cityScore}/100 · Weather: ${state.controls.weather}.\n` +
      `Traffic: Busiest route is ${busiestCorridor.name} at ${busiestCorridor.congestionPct}% (${busiestCorridor.avgSpeedKmh} km/h).\n` +
      `Energy: ${state.energy.totalDemandMw} MW demand / ${state.energy.totalSupplyMw} MW supply (${state.energy.renewableSharePct}% renewable).\n` +
      `Environment: City AQI ${state.environment.cityAqi} (highest in ${worstPolluted.name} at ${worstPolluted.aqi}).\n` +
      `Emergencies: ${state.emergencyReadiness.activeCount} active incident(s), avg response ${state.emergencyReadiness.avgResponseMinutes} min.`,
  };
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
