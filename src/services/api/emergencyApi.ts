/**
 * AlertIQ CIRO — Emergency Dispatch API (ALWAYS MOCKED)
 * Generates realistic Rescue 1122-style dispatch tickets, unit assignments,
 * response ETAs, and call logs. Never connects to a real dispatch system.
 */

import { KEY_LOCATIONS } from './config';
import type {
  EmergencyTicket,
  DispatchUnit,
  CallLogEntry,
  TicketStatus,
  GeoLocation,
  CrisisEvent,
  SeverityLevel,
  MockScenario,
} from '@/services/agents/types';

// ─── ID Generators ────────────────────────────────────────────────

let ticketCounter = 42;
let unitCounter = 1;

function generateTicketNumber(): string {
  ticketCounter++;
  const today = new Date();
  const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  return `R1122-${dateStr}-${String(ticketCounter).padStart(4, '0')}`;
}

function generateUnitId(type: string): string {
  unitCounter++;
  const prefix: Record<string, string> = {
    ambulance: 'AMB',
    fire_truck: 'FIR',
    rescue: 'RSC',
    police: 'POL',
    traffic_police: 'TRF',
  };
  return `${prefix[type] ?? 'UNT'}-${String(unitCounter).padStart(3, '0')}`;
}

// ─── Available Units Pool ─────────────────────────────────────────

const availableUnits: DispatchUnit[] = [
  {
    id: generateUnitId('ambulance'),
    type: 'ambulance',
    callSign: 'Rescue-1122-Alpha',
    location: { latitude: 33.6933, longitude: 73.0502, name: 'PIMS Hospital', sector: 'G-8' },
    status: 'available',
    etaMinutes: 0,
    personnel: 3,
  },
  {
    id: generateUnitId('ambulance'),
    type: 'ambulance',
    callSign: 'Rescue-1122-Bravo',
    location: { latitude: 33.5961, longitude: 73.0478, name: 'Holy Family Hospital', sector: 'Saddar' },
    status: 'available',
    etaMinutes: 0,
    personnel: 3,
  },
  {
    id: generateUnitId('ambulance'),
    type: 'ambulance',
    callSign: 'Rescue-1122-Charlie',
    location: { latitude: 33.7010, longitude: 73.0340, name: 'Polyclinic Hospital', sector: 'F-8' },
    status: 'available',
    etaMinutes: 0,
    personnel: 4,
  },
  {
    id: generateUnitId('fire_truck'),
    type: 'fire_truck',
    callSign: 'Fire-ICT-01',
    location: { latitude: 33.7100, longitude: 73.0580, name: 'Fire Station G-7', sector: 'G-7' },
    status: 'available',
    etaMinutes: 0,
    personnel: 6,
  },
  {
    id: generateUnitId('fire_truck'),
    type: 'fire_truck',
    callSign: 'Fire-RWP-03',
    location: { latitude: 33.5900, longitude: 73.0450, name: 'Fire Station Saddar', sector: 'Saddar' },
    status: 'available',
    etaMinutes: 0,
    personnel: 5,
  },
  {
    id: generateUnitId('rescue'),
    type: 'rescue',
    callSign: 'Rescue-1122-Delta',
    location: { latitude: 33.6634, longitude: 73.0785, name: 'Rescue Station I-8', sector: 'I-8' },
    status: 'available',
    etaMinutes: 0,
    personnel: 4,
  },
  {
    id: generateUnitId('rescue'),
    type: 'rescue',
    callSign: 'Rescue-1122-Echo',
    location: { latitude: 33.6690, longitude: 73.0169, name: 'Rescue Station G-10', sector: 'G-10' },
    status: 'available',
    etaMinutes: 0,
    personnel: 4,
  },
  {
    id: generateUnitId('police'),
    type: 'police',
    callSign: 'ICT-Police-12',
    location: { latitude: 33.7294, longitude: 73.0931, name: 'Blue Area Police Post', sector: 'Blue Area' },
    status: 'available',
    etaMinutes: 0,
    personnel: 4,
  },
  {
    id: generateUnitId('police'),
    type: 'police',
    callSign: 'ICT-Police-07',
    location: { latitude: 33.6690, longitude: 73.0169, name: 'G-10 Police Post', sector: 'G-10' },
    status: 'available',
    etaMinutes: 0,
    personnel: 3,
  },
  {
    id: generateUnitId('traffic_police'),
    type: 'traffic_police',
    callSign: 'Traffic-ICT-05',
    location: { latitude: 33.6939, longitude: 73.0567, name: 'Zero Point', sector: 'G-7' },
    status: 'available',
    etaMinutes: 0,
    personnel: 2,
  },
  {
    id: generateUnitId('traffic_police'),
    type: 'traffic_police',
    callSign: 'Traffic-ICT-11',
    location: { latitude: 33.6650, longitude: 73.0810, name: 'Faizabad', sector: 'I-8' },
    status: 'available',
    etaMinutes: 0,
    personnel: 2,
  },
];

// ─── ETA Calculation (Mock) ───────────────────────────────────────

function calculateETA(unitLocation: GeoLocation, targetLocation: GeoLocation): number {
  const R = 6371;
  const dLat = ((targetLocation.latitude - unitLocation.latitude) * Math.PI) / 180;
  const dLon = ((targetLocation.longitude - unitLocation.longitude) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((unitLocation.latitude * Math.PI) / 180) *
      Math.cos((targetLocation.latitude * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = R * c;

  // Average emergency vehicle speed: 40 km/h in Islamabad traffic
  const etaMinutes = Math.max(3, Math.round((distanceKm / 40) * 60) + Math.floor(Math.random() * 5));
  return etaMinutes;
}

// ─── Call Log Generator ───────────────────────────────────────────

function generateCallLog(
  ticketNumber: string,
  status: TicketStatus,
  crisisType: string,
  location: string,
): CallLogEntry[] {
  const now = new Date();
  const minutesAgo = (m: number) => new Date(now.getTime() - m * 60000).toISOString();

  const logs: CallLogEntry[] = [
    {
      timestamp: minutesAgo(15),
      action: 'Call Received',
      operator: 'Operator Naeem (Badge #1122-045)',
      notes: `Emergency call received for ${crisisType} at ${location}. Caller reported multiple people affected. Call priority elevated to high.`,
    },
    {
      timestamp: minutesAgo(14),
      action: 'Ticket Created',
      operator: 'System',
      notes: `Emergency ticket ${ticketNumber} created. Auto-classified as ${crisisType}. Location confirmed via GPS.`,
    },
    {
      timestamp: minutesAgo(13),
      action: 'Units Alerted',
      operator: 'Dispatcher Asma (Badge #1122-078)',
      notes: `Available units in ${location} sector alerted. Nearest unit identified and dispatched.`,
    },
  ];

  if (status === 'dispatched' || status === 'en_route' || status === 'on_scene' || status === 'resolved') {
    logs.push({
      timestamp: minutesAgo(12),
      action: 'Unit Dispatched',
      operator: 'Dispatcher Asma (Badge #1122-078)',
      notes: 'Primary rescue unit dispatched. ETA communicated to caller. Backup unit on standby.',
    });
  }

  if (status === 'en_route' || status === 'on_scene' || status === 'resolved') {
    logs.push({
      timestamp: minutesAgo(10),
      action: 'Unit En Route',
      operator: 'System (GPS)',
      notes: 'Unit confirmed en route. Live GPS tracking active. Expected arrival updated based on traffic conditions.',
    });
  }

  if (status === 'on_scene' || status === 'resolved') {
    logs.push({
      timestamp: minutesAgo(5),
      action: 'Unit On Scene',
      operator: 'Field Officer Tariq (Badge #1122-112)',
      notes: `Rescue team arrived at ${location}. Situation assessment in progress. Additional resources requested.`,
    });
  }

  if (status === 'resolved') {
    logs.push({
      timestamp: minutesAgo(0),
      action: 'Incident Resolved',
      operator: 'Field Officer Tariq (Badge #1122-112)',
      notes: 'Situation under control. All affected individuals attended to. Scene cleared. Units returning to station.',
    });
  }

  return logs;
}

// ─── Ticket Generators by Scenario ────────────────────────────────

function generateFloodTickets(): EmergencyTicket[] {
  const now = new Date().toISOString();

  const g10Units = availableUnits
    .filter((u) => u.type === 'rescue' || u.type === 'ambulance')
    .slice(0, 3)
    .map((u) => ({
      ...u,
      status: 'dispatched' as const,
      etaMinutes: calculateETA(u.location, KEY_LOCATIONS.G10),
    }));

  const rwpUnits = availableUnits
    .filter((u) => u.type === 'rescue' || u.type === 'fire_truck')
    .slice(0, 2)
    .map((u) => ({
      ...u,
      status: 'en_route' as const,
      etaMinutes: calculateETA(u.location, KEY_LOCATIONS.NullahLeh),
    }));

  return [
    {
      id: `ticket-flood-001`,
      ticketNumber: generateTicketNumber(),
      crisisId: 'crisis-flood-001',
      type: 'flood_rescue',
      severity: 'critical',
      location: { ...KEY_LOCATIONS.G10_Markaz },
      description: 'Severe waterlogging at G-10 Markaz. Multiple vehicles stranded. Approx 15 families trapped in ground-floor shops. Water level rising — currently at 3 feet.',
      status: 'dispatched',
      assignedUnits: g10Units,
      callerInfo: 'Multiple calls received from G-10 residents. Primary caller: Imran Shah (0321-XXXXXXX)',
      createdAt: addMinutes(now, -15),
      updatedAt: addMinutes(now, -2),
      callLog: generateCallLog(
        'R1122-2026-05-20-0043',
        'dispatched',
        'Urban Flooding',
        'G-10 Markaz',
      ),
    },
    {
      id: `ticket-flood-002`,
      ticketNumber: generateTicketNumber(),
      crisisId: 'crisis-flood-001',
      type: 'flood_rescue',
      severity: 'critical',
      location: { ...KEY_LOCATIONS.NullahLeh },
      description: 'Nullah Leh overflow near Pirwadhai. Water entering houses in low-lying area. Multiple families stranded on rooftops. Army assistance requested.',
      status: 'en_route',
      assignedUnits: rwpUnits,
      callerInfo: 'DC Rawalpindi Office direct request. Multiple 1122 calls from Dhok Ratta area.',
      createdAt: addMinutes(now, -25),
      updatedAt: addMinutes(now, -5),
      callLog: generateCallLog(
        'R1122-2026-05-20-0044',
        'en_route',
        'Nullah Overflow / Urban Flooding',
        'Nullah Leh, Pirwadhai',
      ),
    },
    {
      id: `ticket-flood-003`,
      ticketNumber: generateTicketNumber(),
      crisisId: 'crisis-flood-001',
      type: 'vehicle_rescue',
      severity: 'high',
      location: { latitude: 33.6634, longitude: 73.0785, name: 'I-8 Underpass', sector: 'I-8' },
      description: 'I-8 underpass flooded with 5 feet water. 4 cars submerged — occupants already evacuated by bystanders. Fire brigade pumping water. No casualties reported.',
      status: 'on_scene',
      assignedUnits: [
        {
          ...availableUnits[3],
          status: 'on_scene',
          etaMinutes: 0,
        },
      ],
      callerInfo: 'Traffic Police I-8 post report + civilian calls',
      createdAt: addMinutes(now, -35),
      updatedAt: addMinutes(now, -1),
      callLog: generateCallLog(
        'R1122-2026-05-20-0045',
        'on_scene',
        'Vehicle Rescue / Flooding',
        'I-8 Underpass',
      ),
    },
  ];
}

function generateAccidentTickets(): EmergencyTicket[] {
  const now = new Date().toISOString();

  const faizabadUnits = availableUnits
    .filter((u) => u.type === 'ambulance' || u.type === 'police')
    .slice(0, 4)
    .map((u) => ({
      ...u,
      status: 'on_scene' as const,
      etaMinutes: 0,
    }));

  return [
    {
      id: `ticket-acc-001`,
      ticketNumber: generateTicketNumber(),
      crisisId: 'crisis-accident-001',
      type: 'road_accident',
      severity: 'critical',
      location: { ...KEY_LOCATIONS.FaizabadInterchange },
      description: 'Major accident at Faizabad Interchange. Bus brake failure caused collision with 2 private vehicles. 8 injured — 3 critical. Bus passengers being evacuated. Jaws of life deployed for one trapped passenger.',
      status: 'on_scene',
      assignedUnits: faizabadUnits,
      callerInfo: 'Traffic Police Faizabad Post (first report), followed by 23 civilian calls within 5 minutes',
      createdAt: addMinutes(now, -20),
      updatedAt: addMinutes(now, -2),
      callLog: generateCallLog(
        'R1122-2026-05-20-0046',
        'on_scene',
        'Major Road Accident',
        'Faizabad Interchange',
      ),
    },
    {
      id: `ticket-acc-002`,
      ticketNumber: generateTicketNumber(),
      crisisId: 'crisis-accident-001',
      type: 'patient_transport',
      severity: 'high',
      location: { ...KEY_LOCATIONS.FaizabadInterchange },
      description: 'Critical patient transport from Faizabad accident site to PIMS Trauma Center. 3 patients with severe injuries. Blood products requested at PIMS ER.',
      status: 'en_route',
      assignedUnits: [
        {
          ...availableUnits[0],
          status: 'en_route',
          etaMinutes: calculateETA(KEY_LOCATIONS.FaizabadInterchange, KEY_LOCATIONS.PIMs),
        },
        {
          ...availableUnits[1],
          status: 'en_route',
          etaMinutes: calculateETA(KEY_LOCATIONS.FaizabadInterchange, KEY_LOCATIONS.PIMs) + 3,
        },
      ],
      callerInfo: 'Field medic request — Priority Alpha transport',
      createdAt: addMinutes(now, -10),
      updatedAt: addMinutes(now, -1),
      callLog: generateCallLog(
        'R1122-2026-05-20-0047',
        'en_route',
        'Critical Patient Transport',
        'Faizabad → PIMS',
      ),
    },
  ];
}

function generateHeatwaveTickets(): EmergencyTicket[] {
  const now = new Date().toISOString();

  return [
    {
      id: `ticket-heat-001`,
      ticketNumber: generateTicketNumber(),
      crisisId: 'crisis-heatwave-001',
      type: 'medical_emergency',
      severity: 'high',
      location: { ...KEY_LOCATIONS.BlueArea },
      description: 'Heatstroke case at Blue Area construction site. Male labourer (approx. 35 years) collapsed. Unconscious, high body temperature. Coworkers applying first aid.',
      status: 'en_route',
      assignedUnits: [
        {
          ...availableUnits[0],
          status: 'en_route',
          etaMinutes: calculateETA(availableUnits[0].location, KEY_LOCATIONS.BlueArea),
        },
      ],
      callerInfo: 'Coworker Muhammad Akram (0345-XXXXXXX)',
      createdAt: addMinutes(now, -8),
      updatedAt: addMinutes(now, -1),
      callLog: generateCallLog(
        'R1122-2026-05-20-0048',
        'en_route',
        'Heatstroke Emergency',
        'Blue Area Construction Site',
      ),
    },
    {
      id: `ticket-heat-002`,
      ticketNumber: generateTicketNumber(),
      crisisId: 'crisis-heatwave-001',
      type: 'medical_emergency',
      severity: 'medium',
      location: { latitude: 33.6690, longitude: 73.0169, name: 'G-10/4 Residential', sector: 'G-10' },
      description: 'Elderly woman (70+) with heat exhaustion and dehydration. Conscious but disoriented. Family reports 6 hours without electricity (loadshedding). No AC available.',
      status: 'dispatched',
      assignedUnits: [
        {
          ...availableUnits[2],
          status: 'dispatched',
          etaMinutes: calculateETA(availableUnits[2].location, KEY_LOCATIONS.G10),
        },
      ],
      callerInfo: 'Son of patient, Kamran Ali (0333-XXXXXXX)',
      createdAt: addMinutes(now, -5),
      updatedAt: addMinutes(now, -3),
      callLog: generateCallLog(
        'R1122-2026-05-20-0049',
        'dispatched',
        'Heat Exhaustion (Elderly)',
        'G-10/4 Residential',
      ),
    },
  ];
}

// ─── Utilities ────────────────────────────────────────────────────

function addMinutes(isoString: string, minutes: number): string {
  const d = new Date(isoString);
  d.setMinutes(d.getMinutes() + minutes);
  return d.toISOString();
}

// ─── Public API ───────────────────────────────────────────────────

/**
 * Create emergency dispatch tickets for a crisis event.
 * ALWAYS returns mocked data — never connected to real dispatch.
 */
export async function createEmergencyDispatch(
  crisis: CrisisEvent,
): Promise<EmergencyTicket[]> {
  // Small delay to simulate dispatch system
  await new Promise((resolve) => setTimeout(resolve, 500));

  const scenarioMap: Record<string, () => EmergencyTicket[]> = {
    flood: generateFloodTickets,
    accident: generateAccidentTickets,
    heatwave: generateHeatwaveTickets,
  };

  const generator = scenarioMap[crisis.type] ?? generateAccidentTickets;
  const tickets = generator();

  // Override crisis ID
  return tickets.map((t) => ({ ...t, crisisId: crisis.id }));
}

/**
 * Get tickets for a specific scenario directly
 */
export async function getEmergencyTickets(scenario: MockScenario): Promise<EmergencyTicket[]> {
  await new Promise((resolve) => setTimeout(resolve, 300));

  switch (scenario) {
    case 'flood':
      return generateFloodTickets();
    case 'heatwave':
      return generateHeatwaveTickets();
    case 'accident':
      return generateAccidentTickets();
    default:
      return generateAccidentTickets();
  }
}

/**
 * Update ticket status (simulated)
 */
export async function updateTicketStatus(
  ticketId: string,
  newStatus: TicketStatus,
  notes: string,
): Promise<EmergencyTicket | null> {
  // In a real system this would update the ticket in the dispatch system
  // Since we're always mocked, we return a modified ticket
  await new Promise((resolve) => setTimeout(resolve, 200));

  // For the mock, just return null — the orchestrator tracks status via the store
  return null;
}

/**
 * Get all available dispatch units
 */
export function getAvailableUnits(): DispatchUnit[] {
  return availableUnits.filter((u) => u.status === 'available');
}

/**
 * Get unit count by type
 */
export function getUnitCounts(): Record<string, number> {
  return availableUnits.reduce(
    (acc, unit) => {
      acc[unit.type] = (acc[unit.type] ?? 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );
}
