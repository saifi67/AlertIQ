/**
 * AlertIQ CIRO — Pre-built Simulation Data
 * Static social posts, emergency calls, and scenario configs for simulation.
 * Used instead of Gemini to avoid API limits during demo.
 * All data is Pakistan / Twin Cities (Islamabad / Rawalpindi) specific.
 */

export interface SimulatedPost {
  id: string;
  source: "social_media" | "emergency" | "news" | "traffic" | "weather";
  author: string;
  content: string;
  contentUrdu?: string;
  location: { name: string; latitude: number; longitude: number };
  timestamp: number;
  groundTruth: "valid" | "fake";
  fakeRationale?: string;
  crisisType: string;
  severity: "low" | "medium" | "high" | "critical";
  imageKeyword?: string; // for UI icon selection
}

export interface SimulatedEmergencyCall {
  id: string;
  callSign: string; // e.g. "1122-PKT-07"
  caller: string;
  description: string;
  location: { name: string; latitude: number; longitude: number };
  timestamp: number;
  unit: string;
  status: "dispatched" | "en_route" | "on_scene";
  eta: number; // minutes
  priority: 1 | 2 | 3;
  crisisType: string;
}

export interface SimulationScenario {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  crisisType: string;
  posts: SimulatedPost[];
  emergencyCalls: SimulatedEmergencyCall[];
}

// ─── FLOOD SCENARIO ──────────────────────────────────────────────────────────

const FLOOD_POSTS: SimulatedPost[] = [
  {
    id: "fp-001",
    source: "social_media",
    author: "Ahmed_G10",
    content:
      "G-10 mein pani bhar gaya hai, gaariyan phans gayi hain! Rescue 1122 call kar rahe hain. #IslamabadFloods #Emergency",
    contentUrdu: "جی-10 میں پانی بھر گیا ہے، گاڑیاں پھنس گئی ہیں",
    location: { name: "G-10 Markaz, Islamabad", latitude: 33.6940, longitude: 72.9882 },
    timestamp: Date.now() - 300000,
    groundTruth: "valid",
    crisisType: "flood",
    severity: "critical",
  },
  {
    id: "fp-002",
    source: "social_media",
    author: "IslamabadLive",
    content:
      "Flash flood alert: G-10 underpass completely submerged. Avoid this area immediately. Water level rising fast. Multiple cars stuck.",
    location: { name: "G-10 Underpass, Islamabad", latitude: 33.6935, longitude: 72.9875 },
    timestamp: Date.now() - 420000,
    groundTruth: "valid",
    crisisType: "flood",
    severity: "critical",
  },
  {
    id: "fp-003",
    source: "social_media",
    author: "Saira_Rawalpindi",
    content:
      "IJP Road is completely flooded near Faizabad interchange. Traffic jam stretching for 3km. Army called for rescue operation! #RawalpindiFloods",
    location: { name: "IJP Road, Faizabad, Rawalpindi", latitude: 33.7221, longitude: 73.0638 },
    timestamp: Date.now() - 600000,
    groundTruth: "valid",
    crisisType: "flood",
    severity: "high",
  },
  {
    id: "fp-004",
    source: "news",
    author: "Dawn News",
    content:
      "BREAKING: Heavy rainfall causes urban flooding in twin cities. NDMA issues red alert. Nullah Leh reaches danger level. Over 200 families displaced.",
    location: { name: "Islamabad Capital Territory", latitude: 33.7294, longitude: 73.0931 },
    timestamp: Date.now() - 900000,
    groundTruth: "valid",
    crisisType: "flood",
    severity: "critical",
  },
  {
    id: "fp-005",
    source: "social_media",
    author: "FakeNewsAlert",
    content:
      "BREAKING: Faisal Mosque completely submerged in flood! Hundreds trapped inside! Government fleeing! SHARE NOW!",
    location: { name: "Faisal Mosque, Islamabad", latitude: 33.7295, longitude: 73.0386 },
    timestamp: Date.now() - 800000,
    groundTruth: "fake",
    fakeRationale: "Faisal Mosque is on high ground; impossible to flood. No corroborating evidence from any source.",
    crisisType: "flood",
    severity: "critical",
  },
  {
    id: "fp-006",
    source: "social_media",
    author: "Bilal_Tech_ISD",
    content:
      "Blue Area office is fine! People saying it's flooded are wrong. Just light rain here. Stop spreading panic. #Islamabad",
    location: { name: "Blue Area, Islamabad", latitude: 33.7215, longitude: 73.0680 },
    timestamp: Date.now() - 700000,
    groundTruth: "fake",
    fakeRationale: "Contradicts other reports. Exaggerated claim to create confusion.",
    crisisType: "flood",
    severity: "low",
  },
  {
    id: "fp-007",
    source: "emergency",
    author: "Rescue 1122 Dispatch",
    content:
      "Unit 7 dispatched to G-10/2 flooding zone. Water rescue team mobilized. Boat deployment authorized. ETA 8 minutes.",
    location: { name: "G-10/2, Islamabad", latitude: 33.6945, longitude: 72.9890 },
    timestamp: Date.now() - 350000,
    groundTruth: "valid",
    crisisType: "flood",
    severity: "critical",
  },
  {
    id: "fp-008",
    source: "traffic",
    author: "Google Maps Traffic",
    content:
      "Severe traffic congestion on IJP Road. 47 minute delay. Road partially flooded between Pirwadhai and Faizabad. Alternative: Motorway M-1.",
    location: { name: "IJP Road, Rawalpindi", latitude: 33.7200, longitude: 73.0450 },
    timestamp: Date.now() - 250000,
    groundTruth: "valid",
    crisisType: "flood",
    severity: "high",
  },
  {
    id: "fp-009",
    source: "social_media",
    author: "Hassan_G9",
    content:
      "G-9 area bhi phans gaya hai! G-10 se kam nahi hai situation. Koi help kar raha hai kya?",
    location: { name: "G-9 Markaz, Islamabad", latitude: 33.7025, longitude: 73.0100 },
    timestamp: Date.now() - 500000,
    groundTruth: "valid",
    crisisType: "flood",
    severity: "high",
  },
  {
    id: "fp-010",
    source: "social_media",
    author: "PanicUser99",
    content:
      "EARTHQUAKE IN ISLAMABAD! Run! I felt tremors near G-10! Buildings shaking! This is unrelated to flood!",
    location: { name: "G-10, Islamabad", latitude: 33.6940, longitude: 72.9882 },
    timestamp: Date.now() - 450000,
    groundTruth: "fake",
    fakeRationale: "No seismic activity recorded. Likely panic from flood situation causing false perception.",
    crisisType: "earthquake",
    severity: "critical",
  },
];

const FLOOD_EMERGENCY_CALLS: SimulatedEmergencyCall[] = [
  {
    id: "ec-001",
    callSign: "1122-ISB-07",
    caller: "Rescue 1122 Operations",
    description: "Water rescue team dispatched to G-10/2. 12 vehicles stranded. Water level at 1.8m. Boat deployment authorized.",
    location: { name: "G-10/2 Street 14, Islamabad", latitude: 33.6945, longitude: 72.9890 },
    timestamp: Date.now() - 300000,
    unit: "Rescue 1122 Unit 7",
    status: "en_route",
    eta: 8,
    priority: 1,
    crisisType: "flood",
  },
  {
    id: "ec-002",
    callSign: "1122-ISB-12",
    caller: "Rescue 1122 Operations",
    description: "Road clearing team dispatched to G-10 Markaz main boulevard. Traffic management priority.",
    location: { name: "G-10 Markaz Main Boulevard, Islamabad", latitude: 33.6938, longitude: 72.9877 },
    timestamp: Date.now() - 250000,
    unit: "Rescue 1122 Unit 12",
    status: "dispatched",
    eta: 12,
    priority: 2,
    crisisType: "flood",
  },
  {
    id: "ec-003",
    callSign: "NDMA-001",
    caller: "NDMA Command Center",
    description: "National Disaster Red Alert issued for ICT and Rawalpindi Division. NDMA Response Team 3 mobilized.",
    location: { name: "NDMA HQ, Islamabad", latitude: 33.7180, longitude: 73.0660 },
    timestamp: Date.now() - 600000,
    unit: "NDMA Response Team 3",
    status: "dispatched",
    eta: 20,
    priority: 1,
    crisisType: "flood",
  },
];

// ─── HEATWAVE SCENARIO ────────────────────────────────────────────────────────

const HEAT_POSTS: SimulatedPost[] = [
  {
    id: "hp-001",
    source: "social_media",
    author: "Isloo_Weather",
    content:
      "47°C in Islamabad today! PMD records highest temperature in 15 years. Outdoor labour suspended. All schools closed. Stay indoors! #HeatwaveAlert",
    location: { name: "Islamabad Capital Territory", latitude: 33.7294, longitude: 73.0931 },
    timestamp: Date.now() - 400000,
    groundTruth: "valid",
    crisisType: "heatwave",
    severity: "critical",
  },
  {
    id: "hp-002",
    source: "emergency",
    author: "PIMS Hospital",
    content:
      "12 heatstroke cases admitted to PIMS in last 3 hours. Emergency ward at 90% capacity. Medical alert issued for ICT.",
    location: { name: "PIMS Hospital, Islamabad", latitude: 33.7147, longitude: 73.0647 },
    timestamp: Date.now() - 300000,
    groundTruth: "valid",
    crisisType: "heatwave",
    severity: "critical",
  },
  {
    id: "hp-003",
    source: "news",
    author: "Geo News",
    content:
      "PMD extends heatwave warning for next 72 hours. Citizens advised to limit outdoor activity between 11am-4pm. Cooling centers opened in 15 locations.",
    location: { name: "Islamabad Capital Territory", latitude: 33.7294, longitude: 73.0931 },
    timestamp: Date.now() - 700000,
    groundTruth: "valid",
    crisisType: "heatwave",
    severity: "high",
  },
];

const HEAT_EMERGENCY_CALLS: SimulatedEmergencyCall[] = [
  {
    id: "hec-001",
    callSign: "EMS-PIMS-01",
    caller: "PIMS Emergency",
    description: "Mass casualty event - heatstroke victims. Requesting mobile medical units. 12 patients, 3 critical.",
    location: { name: "PIMS Hospital, Islamabad", latitude: 33.7147, longitude: 73.0647 },
    timestamp: Date.now() - 250000,
    unit: "CDA Mobile Medical Unit 2",
    status: "on_scene",
    eta: 0,
    priority: 1,
    crisisType: "heatwave",
  },
];

// ─── ACCIDENT SCENARIO ────────────────────────────────────────────────────────

const ACCIDENT_POSTS: SimulatedPost[] = [
  {
    id: "ap-001",
    source: "social_media",
    author: "RWP_Traffic",
    content:
      "Major accident on Murree Road near Faizabad! 3 vehicles involved. Road completely blocked. Avoid this route!",
    location: { name: "Murree Road, Faizabad, Rawalpindi", latitude: 33.7220, longitude: 73.0640 },
    timestamp: Date.now() - 200000,
    groundTruth: "valid",
    crisisType: "accident",
    severity: "high",
  },
  {
    id: "ap-002",
    source: "emergency",
    author: "Rescue 1122",
    content:
      "Multi-vehicle collision on Murree Road. 2 injured, 1 critical. Ambulance dispatched. Traffic police requested for road clearance.",
    location: { name: "Murree Road near Faizabad, Rawalpindi", latitude: 33.7225, longitude: 73.0645 },
    timestamp: Date.now() - 180000,
    groundTruth: "valid",
    crisisType: "accident",
    severity: "high",
  },
];

const ACCIDENT_EMERGENCY_CALLS: SimulatedEmergencyCall[] = [
  {
    id: "aec-001",
    callSign: "1122-RWP-04",
    caller: "Rescue 1122",
    description: "Ambulance dispatched to Murree Road accident. 2 injured. Requesting blood bank coordination at Holy Family Hospital.",
    location: { name: "Murree Road, Faizabad", latitude: 33.7220, longitude: 73.0640 },
    timestamp: Date.now() - 150000,
    unit: "Rescue 1122 Ambulance Unit 4",
    status: "en_route",
    eta: 5,
    priority: 1,
    crisisType: "accident",
  },
];

// ─── SCENARIOS REGISTRY ───────────────────────────────────────────────────────

export const SIMULATION_SCENARIOS: SimulationScenario[] = [
  {
    id: "scenario-unified",
    name: "Unified Twin Cities Scenario",
    description: "Generates 5 distinct incidents across Islamabad (3 valid, 2 fake). Tests fake news detection and filtering.",
    icon: "git-merge",
    color: "#8B5CF6",
    crisisType: "multi",
    posts: [
      // Case 1: G-10 Flood (Valid)
      {
        id: "uf-001",
        source: "social_media",
        author: "Ahmed_G10",
        content: "G-10 mein pani bhar gaya hai, gaariyan phans gayi hain! Rescue 1122 call kar rahe hain. #IslamabadFloods",
        location: { name: "G-10 Markaz, Islamabad", latitude: 33.6695, longitude: 73.0162 },
        timestamp: Date.now() - 300000,
        groundTruth: "valid",
        crisisType: "flood",
        severity: "critical",
      },
      {
        id: "uf-002",
        source: "social_media",
        author: "IslamabadLive",
        content: "Flash flood alert: G-10 underpass completely submerged. Avoid G-10 immediately.",
        location: { name: "G-10 Markaz, Islamabad", latitude: 33.6695, longitude: 73.0162 },
        timestamp: Date.now() - 420000,
        groundTruth: "valid",
        crisisType: "flood",
        severity: "critical",
      },
      // Case 2: Faisal Mosque Flooded (Fake - Flooding Faisal Mosque is impossible)
      {
        id: "uf-003",
        source: "social_media",
        author: "FakeNewsAlert",
        content: "BREAKING: Faisal Mosque completely submerged in flood! Hundreds trapped inside the main courtyard! SHARE NOW!",
        location: { name: "Faisal Mosque, Islamabad", latitude: 33.7296, longitude: 73.0372 },
        timestamp: Date.now() - 800000,
        groundTruth: "fake",
        fakeRationale: "Faisal Mosque is built on highly elevated terrain at the foothills of the Margalla Hills. It is physically impossible to submerge it in an urban flood. No emergency services have reported any flooding there.",
        crisisType: "flood",
        severity: "critical",
      },
      // Case 3: Faizabad Accident (Valid)
      {
        id: "uf-004",
        source: "social_media",
        author: "RWP_Traffic",
        content: "Major accident on Murree Road near Faizabad! 3 vehicles involved. Road completely blocked. Avoid this route!",
        location: { name: "Faizabad Interchange, Islamabad", latitude: 33.6650, longitude: 73.0810 },
        timestamp: Date.now() - 200000,
        groundTruth: "valid",
        crisisType: "accident",
        severity: "high",
      },
      // Case 4: Islamabad Heatwave (Valid)
      {
        id: "uf-005",
        source: "social_media",
        author: "Isloo_Weather",
        content: "47°C in Islamabad today! PMD records highest temperature in 15 years. Stay hydrated! #HeatwaveAlert",
        location: { name: "Blue Area, Islamabad", latitude: 33.7294, longitude: 73.0931 },
        timestamp: Date.now() - 400000,
        groundTruth: "valid",
        crisisType: "heatwave",
        severity: "critical",
      },
      // Case 5: Blue Area Giant Sinkhole (Fake - exaggerated rumors)
      {
        id: "uf-006",
        source: "social_media",
        author: "ClickbaitPk",
        content: "URGENT: Massive 50-meter deep sinkhole opens in Blue Area Jinnah Avenue! Swallowing multiple commercial plazas!",
        location: { name: "Blue Area, Islamabad", latitude: 33.7294, longitude: 73.0931 },
        timestamp: Date.now() - 500000,
        groundTruth: "fake",
        fakeRationale: "Physical inspection of Jinnah Avenue in Blue Area reveals only routine minor maintenance work and a tiny pothole. The rumor of a 50m sinkhole is completely false and unsubstantiated.",
        crisisType: "roadBlock",
        severity: "critical",
      }
    ],
    emergencyCalls: [
      {
        id: "uec-001",
        callSign: "1122-ISB-07",
        caller: "Rescue 1122 Operations",
        description: "Water rescue team dispatched to G-10 Markaz. 12 vehicles stranded. Water level at 1.8m.",
        location: { name: "G-10 Markaz, Islamabad", latitude: 33.6695, longitude: 73.0162 },
        timestamp: Date.now() - 300000,
        unit: "Rescue 1122 Unit 7",
        status: "en_route",
        eta: 8,
        priority: 1,
        crisisType: "flood",
      },
      {
        id: "uec-002",
        callSign: "1122-RWP-04",
        caller: "Rescue 1122",
        description: "Ambulance dispatched to Faizabad accident. 2 injured.",
        location: { name: "Faizabad Interchange, Islamabad", latitude: 33.6650, longitude: 73.0810 },
        timestamp: Date.now() - 150000,
        unit: "Rescue 1122 Ambulance Unit 4",
        status: "en_route",
        eta: 5,
        priority: 1,
        crisisType: "accident",
      }
    ],
  },
  {
    id: "scenario-flood",
    name: "Urban Flash Flood",
    description: "Heavy monsoon rainfall causing urban flooding across G-10 and IJP Road. Classic Twin Cities crisis.",
    icon: "water",
    color: "#3B82F6",
    crisisType: "flood",
    posts: FLOOD_POSTS,
    emergencyCalls: FLOOD_EMERGENCY_CALLS,
  },
  {
    id: "scenario-heat",
    name: "Extreme Heatwave",
    description: "47°C record temperature causing mass heatstroke events and medical emergency in Islamabad.",
    icon: "sunny",
    color: "#EF4444",
    crisisType: "heatwave",
    posts: HEAT_POSTS,
    emergencyCalls: HEAT_EMERGENCY_CALLS,
  },
  {
    id: "scenario-accident",
    name: "Multi-Vehicle Accident",
    description: "Major road accident on Murree Road causing critical injuries and road blockage.",
    icon: "car-sport",
    color: "#F59E0B",
    crisisType: "accident",
    posts: ACCIDENT_POSTS,
    emergencyCalls: ACCIDENT_EMERGENCY_CALLS,
  },
];
