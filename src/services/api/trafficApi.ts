/**
 * AlertIQ CIRO — Traffic API Service
 * Google Routes API integration with Islamabad-specific mock traffic data.
 * Falls back to static mock data if Gemini is unavailable.
 */

import {
  USE_MOCK_TRAFFIC,
  GOOGLE_MAPS_API_KEY,
  GOOGLE_ROUTES_BASE_URL,
  KEY_LOCATIONS,
  API_TIMEOUTS,
} from './config';
import type {
  TrafficData,
  TrafficIncident,
  Route,
  GeoLocation,
  MockScenario,
} from '@/services/agents/types';

// ─── Real Google Routes API ───────────────────────────────────────

async function fetchRealTraffic(
  origin: GeoLocation,
  destination: GeoLocation,
): Promise<Route> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUTS.traffic);

  try {
    const response = await fetch(`${GOOGLE_ROUTES_BASE_URL}/directions/v2:computeRoutes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': GOOGLE_MAPS_API_KEY,
        'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters,routes.polyline,routes.description',
      },
      body: JSON.stringify({
        origin: {
          location: {
            latLng: { latitude: origin.latitude, longitude: origin.longitude },
          },
        },
        destination: {
          location: {
            latLng: { latitude: destination.latitude, longitude: destination.longitude },
          },
        },
        travelMode: 'DRIVE',
        routingPreference: 'TRAFFIC_AWARE',
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Google Routes API error: ${response.status}`);
    }

    const data = await response.json();
    const route = data.routes?.[0];

    return {
      id: `route-${Date.now()}`,
      name: route?.description ?? `${origin.name} → ${destination.name}`,
      origin,
      destination,
      distanceKm: (route?.distanceMeters ?? 0) / 1000,
      normalDurationMinutes: 0,
      currentDurationMinutes: parseInt(route?.duration ?? '0') / 60,
      congestionLevel: 'moderate',
      incidents: [],
    };
  } finally {
    clearTimeout(timeout);
  }
}

// ─── Static Mock Data ─────────────────────────────────────────────

function generateMockTrafficNormal(): TrafficData {
  const now = new Date().toISOString();
  return {
    timestamp: now,
    region: 'Islamabad/Rawalpindi',
    overallCongestion: 'moderate',
    averageSpeed: 35,
    delayMinutes: 12,
    incidents: [
      {
        id: 'inc-norm-001',
        type: 'construction',
        location: { latitude: 33.7100, longitude: 73.0580, name: '7th Avenue near G-7', sector: 'G-7' },
        description: 'CDA road resurfacing work on 7th Avenue. One lane closed near G-7/G-8 interchange.',
        severity: 'low',
        startTime: addHours(now, -6),
        estimatedClearTime: addHours(now, 18),
        affectedRoads: ['7th Avenue', 'G-7/G-8 Interchange'],
        detour: 'Use Margalla Road or 9th Avenue as alternate',
      },
      {
        id: 'inc-norm-002',
        type: 'breakdown',
        location: { latitude: 33.6650, longitude: 73.0810, name: 'Faizabad Interchange', sector: 'I-8' },
        description: 'Trailer breakdown at Faizabad Interchange. Traffic slow in Islamabad-bound lane.',
        severity: 'low',
        startTime: addHours(now, -1),
        estimatedClearTime: addHours(now, 1),
        affectedRoads: ['Faizabad Interchange', 'Islamabad Expressway'],
        detour: 'Take IJP Road via I-9 to reach I-8',
      },
    ],
    routes: [
      {
        id: 'route-g10-f8',
        name: 'G-10 to F-8 via Khayaban-e-Iqbal',
        origin: KEY_LOCATIONS.G10,
        destination: KEY_LOCATIONS.F8,
        distanceKm: 5.2,
        normalDurationMinutes: 12,
        currentDurationMinutes: 18,
        congestionLevel: 'moderate',
        incidents: [],
      },
      {
        id: 'route-blue-saddar',
        name: 'Blue Area to Saddar via Murree Road',
        origin: KEY_LOCATIONS.BlueArea,
        destination: KEY_LOCATIONS.Saddar,
        distanceKm: 16.8,
        normalDurationMinutes: 25,
        currentDurationMinutes: 38,
        congestionLevel: 'heavy',
        incidents: ['inc-norm-002'],
      },
      {
        id: 'route-i8-pims',
        name: 'I-8 to PIMS Hospital via Expressway',
        origin: KEY_LOCATIONS.I8,
        destination: KEY_LOCATIONS.PIMs,
        distanceKm: 7.1,
        normalDurationMinutes: 14,
        currentDurationMinutes: 20,
        congestionLevel: 'moderate',
        incidents: [],
      },
    ],
  };
}

function generateMockTrafficFlood(): TrafficData {
  const now = new Date().toISOString();
  return {
    timestamp: now,
    region: 'Islamabad/Rawalpindi',
    overallCongestion: 'gridlock',
    averageSpeed: 8,
    delayMinutes: 65,
    incidents: [
      {
        id: 'inc-flood-001',
        type: 'flooding',
        location: { latitude: 33.6690, longitude: 73.0169, name: 'G-10 Markaz', sector: 'G-10' },
        description: 'Severe waterlogging at G-10 Markaz. 3 feet of standing water on main road. Multiple vehicles stranded. Rescue 1122 dispatched.',
        severity: 'critical',
        startTime: addHours(now, -2),
        affectedRoads: ['G-10 Markaz Main Road', 'G-10/G-11 Link Road', 'Khayaban-e-Iqbal (G-10 Section)'],
        detour: 'Use E-11 to G-9 via Margalla Highway',
      },
      {
        id: 'inc-flood-002',
        type: 'flooding',
        location: { latitude: 33.6100, longitude: 73.0500, name: 'IJP Road near Nullah Leh', sector: 'Rawalpindi' },
        description: 'Nullah Leh overflow has submerged IJP Road. Complete road closure between Pirwadhai and Faizabad. Emergency vehicles only.',
        severity: 'critical',
        startTime: addHours(now, -3),
        affectedRoads: ['IJP Road', 'Pirwadhai Chowk', 'Nullah Leh Bridge'],
        detour: 'IJP Road completely closed. Use Islamabad Expressway via I-9 Industrial Area',
      },
      {
        id: 'inc-flood-003',
        type: 'flooding',
        location: { latitude: 33.6634, longitude: 73.0785, name: 'I-8 Markaz Underpass', sector: 'I-8' },
        description: 'I-8 underpass completely flooded with 5 feet of water. 4 cars submerged. Fire brigade pumping water.',
        severity: 'high',
        startTime: addHours(now, -1),
        estimatedClearTime: addHours(now, 4),
        affectedRoads: ['I-8 Underpass', 'I-8/I-9 Link'],
        detour: 'Use I-8 service road to bypass underpass',
      },
      {
        id: 'inc-flood-004',
        type: 'road_closure',
        location: { latitude: 33.5961, longitude: 73.0478, name: 'Saddar Rawalpindi', sector: 'Saddar' },
        description: 'Multiple roads closed in Saddar due to waterlogging. Commercial Market, Bank Road, and Murree Road (Saddar section) all impassable.',
        severity: 'high',
        startTime: addHours(now, -2),
        affectedRoads: ['Commercial Market Road', 'Bank Road', 'Murree Road (Saddar)'],
        detour: 'Avoid Saddar entirely. Use GT Road or Islamabad Expressway for north-south travel.',
      },
      {
        id: 'inc-flood-005',
        type: 'accident',
        location: { latitude: 33.6939, longitude: 73.0567, name: 'Zero Point Interchange', sector: 'G-7' },
        description: 'Multi-vehicle pile-up on wet surface at Zero Point. 3 cars involved. Ambulance on scene. Right lane blocked.',
        severity: 'medium',
        startTime: addHours(now, -0.5),
        estimatedClearTime: addHours(now, 1.5),
        affectedRoads: ['Zero Point Interchange', 'Constitution Avenue'],
        detour: 'Use Faisal Avenue to bypass Zero Point',
      },
    ],
    routes: [
      {
        id: 'route-g10-f8-flood',
        name: 'G-10 to F-8 (FLOOD AFFECTED)',
        origin: KEY_LOCATIONS.G10,
        destination: KEY_LOCATIONS.F8,
        distanceKm: 5.2,
        normalDurationMinutes: 12,
        currentDurationMinutes: 55,
        congestionLevel: 'gridlock',
        incidents: ['inc-flood-001'],
      },
      {
        id: 'route-g10-f8-alt',
        name: 'G-10 to F-8 via E-11 (Alternate)',
        origin: KEY_LOCATIONS.G10,
        destination: KEY_LOCATIONS.F8,
        distanceKm: 9.8,
        normalDurationMinutes: 18,
        currentDurationMinutes: 32,
        congestionLevel: 'heavy',
        incidents: [],
        isAlternate: true,
      },
      {
        id: 'route-blue-saddar-flood',
        name: 'Blue Area to Saddar (FLOOD AFFECTED)',
        origin: KEY_LOCATIONS.BlueArea,
        destination: KEY_LOCATIONS.Saddar,
        distanceKm: 16.8,
        normalDurationMinutes: 25,
        currentDurationMinutes: 120,
        congestionLevel: 'gridlock',
        incidents: ['inc-flood-002', 'inc-flood-004'],
      },
      {
        id: 'route-i8-pims-flood',
        name: 'I-8 to PIMS Hospital (FLOOD AFFECTED)',
        origin: KEY_LOCATIONS.I8,
        destination: KEY_LOCATIONS.PIMs,
        distanceKm: 7.1,
        normalDurationMinutes: 14,
        currentDurationMinutes: 45,
        congestionLevel: 'severe',
        incidents: ['inc-flood-003', 'inc-flood-005'],
      },
      {
        id: 'route-i8-pims-alt',
        name: 'I-8 to PIMS via 9th Avenue (Alternate)',
        origin: KEY_LOCATIONS.I8,
        destination: KEY_LOCATIONS.PIMs,
        distanceKm: 10.3,
        normalDurationMinutes: 20,
        currentDurationMinutes: 35,
        congestionLevel: 'heavy',
        incidents: [],
        isAlternate: true,
      },
    ],
  };
}

function generateMockTrafficHeatwave(): TrafficData {
  const now = new Date().toISOString();
  return {
    timestamp: now,
    region: 'Islamabad/Rawalpindi',
    overallCongestion: 'moderate',
    averageSpeed: 30,
    delayMinutes: 15,
    incidents: [
      {
        id: 'inc-heat-001',
        type: 'breakdown',
        location: { latitude: 33.7294, longitude: 73.0931, name: 'Blue Area Jinnah Avenue', sector: 'Blue Area' },
        description: 'Overheated truck stalled on Jinnah Avenue near Blue Area. Engine seized due to extreme heat. Tow truck en route.',
        severity: 'low',
        startTime: addHours(now, -0.5),
        estimatedClearTime: addHours(now, 1),
        affectedRoads: ['Jinnah Avenue'],
        detour: 'Use Constitution Avenue',
      },
      {
        id: 'inc-heat-002',
        type: 'road_closure',
        location: { latitude: 33.6852, longitude: 73.0003, name: 'E-11 Markaz', sector: 'E-11' },
        description: 'Road surface melting on E-11 Markaz main road due to extreme heat (47°C). CDA has barricaded affected section.',
        severity: 'medium',
        startTime: addHours(now, -2),
        estimatedClearTime: addHours(now, 8),
        affectedRoads: ['E-11 Main Road'],
        detour: 'Use E-11/D-12 link road',
      },
    ],
    routes: [
      {
        id: 'route-g10-f8-heat',
        name: 'G-10 to F-8 via Khayaban-e-Iqbal',
        origin: KEY_LOCATIONS.G10,
        destination: KEY_LOCATIONS.F8,
        distanceKm: 5.2,
        normalDurationMinutes: 12,
        currentDurationMinutes: 16,
        congestionLevel: 'moderate',
        incidents: [],
      },
      {
        id: 'route-blue-saddar-heat',
        name: 'Blue Area to Saddar via Murree Road',
        origin: KEY_LOCATIONS.BlueArea,
        destination: KEY_LOCATIONS.Saddar,
        distanceKm: 16.8,
        normalDurationMinutes: 25,
        currentDurationMinutes: 35,
        congestionLevel: 'moderate',
        incidents: ['inc-heat-001'],
      },
    ],
  };
}

function generateMockTrafficAccident(): TrafficData {
  const now = new Date().toISOString();
  return {
    timestamp: now,
    region: 'Islamabad/Rawalpindi',
    overallCongestion: 'heavy',
    averageSpeed: 18,
    delayMinutes: 35,
    incidents: [
      {
        id: 'inc-acc-001',
        type: 'accident',
        location: { latitude: 33.6650, longitude: 73.0810, name: 'Faizabad Interchange', sector: 'I-8' },
        description: 'Major accident at Faizabad Interchange. Bus and 2 cars involved. 8 injured, 3 critical. Rescue 1122, Traffic Police, and ambulances on scene. All lanes towards Rawalpindi blocked.',
        severity: 'critical',
        startTime: addHours(now, -0.5),
        estimatedClearTime: addHours(now, 3),
        affectedRoads: ['Faizabad Interchange', 'Islamabad Expressway (Southbound)', 'Murree Road'],
        detour: 'Use IJP Road or 9th Avenue to bypass Faizabad',
      },
      {
        id: 'inc-acc-002',
        type: 'accident',
        location: { latitude: 33.6100, longitude: 73.0500, name: 'IJP Road near Pirwadhai', sector: 'Rawalpindi' },
        description: 'Motorbike hit by speeding car near Pirwadhai. One lane blocked. Police investigating.',
        severity: 'medium',
        startTime: addHours(now, -1),
        estimatedClearTime: addHours(now, 0.5),
        affectedRoads: ['IJP Road'],
      },
    ],
    routes: [
      {
        id: 'route-g10-f8-acc',
        name: 'G-10 to F-8 via Khayaban-e-Iqbal',
        origin: KEY_LOCATIONS.G10,
        destination: KEY_LOCATIONS.F8,
        distanceKm: 5.2,
        normalDurationMinutes: 12,
        currentDurationMinutes: 22,
        congestionLevel: 'heavy',
        incidents: [],
      },
      {
        id: 'route-faizabad-pims',
        name: 'Faizabad to PIMS (ACCIDENT)',
        origin: KEY_LOCATIONS.FaizabadInterchange,
        destination: KEY_LOCATIONS.PIMs,
        distanceKm: 5.5,
        normalDurationMinutes: 12,
        currentDurationMinutes: 55,
        congestionLevel: 'gridlock',
        incidents: ['inc-acc-001'],
      },
      {
        id: 'route-faizabad-pims-alt',
        name: 'Faizabad to PIMS via 9th Avenue (Alternate)',
        origin: KEY_LOCATIONS.FaizabadInterchange,
        destination: KEY_LOCATIONS.PIMs,
        distanceKm: 9.2,
        normalDurationMinutes: 18,
        currentDurationMinutes: 28,
        congestionLevel: 'moderate',
        incidents: [],
        isAlternate: true,
      },
    ],
  };
}

// ─── Utility ──────────────────────────────────────────────────────

function addHours(isoString: string, hours: number): string {
  const d = new Date(isoString);
  d.setHours(d.getHours() + Math.floor(hours));
  d.setMinutes(d.getMinutes() + Math.round((hours % 1) * 60));
  return d.toISOString();
}

// ─── Public API ───────────────────────────────────────────────────

/**
 * Get traffic data — real or mock.
 */
export async function getTrafficData(scenario: MockScenario = 'normal'): Promise<TrafficData> {
  if (!USE_MOCK_TRAFFIC && (GOOGLE_MAPS_API_KEY as string) !== 'PLACEHOLDER_GOOGLE_MAPS_KEY') {
    // For real API, we'd aggregate multiple route queries
    const route = await fetchRealTraffic(KEY_LOCATIONS.G10, KEY_LOCATIONS.F8);
    return {
      timestamp: new Date().toISOString(),
      region: 'Islamabad/Rawalpindi',
      overallCongestion: route.congestionLevel,
      incidents: [],
      routes: [route],
      averageSpeed: route.distanceKm / (route.currentDurationMinutes / 60),
      delayMinutes: route.currentDurationMinutes - route.normalDurationMinutes,
    };
  }

  switch (scenario) {
    case 'flood':
      return generateMockTrafficFlood();
    case 'heatwave':
      return generateMockTrafficHeatwave();
    case 'accident':
      return generateMockTrafficAccident();
    default:
      return generateMockTrafficNormal();
  }
}

/**
 * Get route between two locations
 */
export async function getRoute(
  origin: GeoLocation,
  destination: GeoLocation,
  scenario: MockScenario = 'normal',
): Promise<Route[]> {
  const trafficData = await getTrafficData(scenario);
  return trafficData.routes.filter(
    (r) =>
      Math.abs(r.origin.latitude - origin.latitude) < 0.01 &&
      Math.abs(r.destination.latitude - destination.latitude) < 0.01,
  );
}

/**
 * Get all active traffic incidents
 */
export async function getTrafficIncidents(scenario: MockScenario = 'normal'): Promise<TrafficIncident[]> {
  const data = await getTrafficData(scenario);
  return data.incidents;
}
