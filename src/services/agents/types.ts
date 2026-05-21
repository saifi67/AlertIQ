/**
 * AlertIQ CIRO — Master Type Definitions
 * All shared TypeScript interfaces for agents, signals, crises, actions, and API data.
 */

import { SeverityLevel } from '@/constants/theme';
import { SignalSource, AgentName } from '@/constants/crisisTypes';

// ─── Re-exports ───────────────────────────────────────────────────
export type { SeverityLevel } from '@/constants/theme';
export type { SignalSource, AgentName } from '@/constants/crisisTypes';

// ─── Geo & Location ───────────────────────────────────────────────
export interface GeoLocation {
  latitude: number;
  longitude: number;
  name?: string;
  sector?: string; // e.g. G-10, F-8, Blue Area
}

// ─── Raw Signal ───────────────────────────────────────────────────
export interface RawSignal {
  id: string;
  source: SignalSource;
  content: string;
  timestamp: string; // ISO 8601
  metadata: {
    ground_truth_label?: 'valid' | 'fake';
    fake_rationale?: string | null;
    [key: string]: unknown;
  };
  location?: GeoLocation;
}

// ─── Processed Signal ─────────────────────────────────────────────
export interface ProcessedSignal {
  id: string;
  rawSignalId: string;
  source: SignalSource;
  content: string;
  normalizedContent: string;
  timestamp: string;
  location: GeoLocation | null;
  crisisType: string;
  severity: SeverityLevel;
  confidence: number; // 0-1
  sentiment: 'negative' | 'neutral' | 'positive' | 'urgent';
  language: 'en' | 'ur' | 'roman_urdu' | 'mixed';
  keywords: string[];
  entities: string[];
  isRelevant: boolean;
  metadata?: {
    ground_truth_label?: 'valid' | 'fake';
    fake_rationale?: string | null;
    [key: string]: unknown;
  };
}

// ─── Crisis Event ─────────────────────────────────────────────────
export interface CrisisEvent {
  id: string;
  type: string;
  title: string;
  description: string;
  severity: SeverityLevel;
  confidence: number; // 0-1
  location: GeoLocation;
  affectedArea: {
    radiusKm: number;
    sectors: string[];
    estimatedPopulation: number;
  };
  signals: ProcessedSignal[];
  signalCount: number;
  startTime: string;
  lastUpdated: string;
  status: 'detected' | 'confirmed' | 'active' | 'escalating' | 'de_escalating' | 'resolved' | 'fake';
  explanation: string; // AI reasoning for detection or fake identification
  fakeRationale?: string;
  relatedCrises?: string[]; // IDs of related crises
  tags: string[];
}

// ─── Action & Action Plan ─────────────────────────────────────────
export type ActionCategory =
  | 'traffic_rerouting'
  | 'emergency_dispatch'
  | 'public_alert'
  | 'resource_allocation'
  | 'evacuation'
  | 'shelter_activation'
  | 'medical_response'
  | 'infrastructure_repair'
  | 'communication';

export type ActionPriority = 'immediate' | 'high' | 'medium' | 'low';
export type ActionStatus = 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled';

export interface Action {
  id: string;
  category: ActionCategory;
  title: string;
  description: string;
  priority: ActionPriority;
  status: ActionStatus;
  target: string; // e.g. "G-10 Markaz", "IJP Road"
  targetLocation?: GeoLocation;
  estimatedImpact: string;
  estimatedDuration: string; // e.g. "30 minutes"
  assignedTo: string; // e.g. "Rescue 1122", "Traffic Police"
  dependencies: string[]; // IDs of dependent actions
  resources: string[];
}

export interface ActionPlan {
  id: string;
  crisisId: string;
  actions: Action[];
  totalActions: number;
  estimatedCompletionTime: string;
  reasoning: string;
  createdAt: string;
  overallPriority: ActionPriority;
}

// ─── Simulation ───────────────────────────────────────────────────
export interface OutcomeMetrics {
  responseTimeMinutes: number;
  populationProtected: number;
  roadsCleared: number;
  emergencyUnitsDeployed: number;
  estimatedDamagePrevented: string; // e.g. "PKR 2.5 Crore"
  casualtiesAverted: number;
  overallEffectiveness: number; // 0-100
}

export interface BeforeAfterScenario {
  metric: string;
  before: string;
  after: string;
  improvement: string;
  icon: string;
}

export interface SimulationTimelineStep {
  timestamp: string;
  agentName: AgentName;
  action: string;
  detail: string;
  status: 'completed' | 'in_progress' | 'pending';
}

export interface SimulationResult {
  id: string;
  crisisId: string;
  actionPlanId: string;
  outcomeMetrics: OutcomeMetrics;
  beforeAfterScenarios: BeforeAfterScenario[];
  timeline: SimulationTimelineStep[];
  emergencyTickets: EmergencyTicket[];
  simulatedAlerts: SimulatedAlert[];
  overallScore: number; // 0-100
  summary: string;
  startedAt: string;
  completedAt: string;
}

export interface SimulatedAlert {
  id: string;
  type: 'sms' | 'push' | 'siren' | 'broadcast';
  message: string;
  messageUrdu: string;
  targetArea: string;
  recipientCount: number;
  sentAt: string;
}

// ─── Emergency Dispatch ───────────────────────────────────────────
export type TicketStatus = 'received' | 'dispatched' | 'en_route' | 'on_scene' | 'resolved';

export interface DispatchUnit {
  id: string;
  type: 'ambulance' | 'fire_truck' | 'rescue' | 'police' | 'traffic_police';
  callSign: string; // e.g. "Rescue-1122-Alpha"
  location: GeoLocation;
  status: 'available' | 'dispatched' | 'en_route' | 'on_scene' | 'returning';
  etaMinutes: number;
  personnel: number;
}

export interface EmergencyTicket {
  id: string;
  ticketNumber: string; // e.g. "R1122-2026-05-20-0042"
  crisisId: string;
  type: string;
  severity: SeverityLevel;
  location: GeoLocation;
  description: string;
  status: TicketStatus;
  assignedUnits: DispatchUnit[];
  callerInfo?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  callLog: CallLogEntry[];
}

export interface CallLogEntry {
  timestamp: string;
  action: string;
  operator: string;
  notes: string;
}

// ─── Agent Traces ─────────────────────────────────────────────────
export interface AgentTraceStep {
  step?: number;
  action: string;
  title?: string;
  input: string;
  output: string;
  timestamp: string;
  durationMs: number;
  tokensUsed?: number;
  reasoning?: string;
}

export interface AgentTrace {
  id: string;
  agentName: AgentName;
  pipelineId?: string;
  sessionId?: string;
  startedAt: number | string;
  completedAt?: number | string;
  status: 'pending' | 'running' | 'completed' | 'error' | 'success' | 'partial';
  steps: AgentTraceStep[];
  duration?: number;
  totalDurationMs?: number;
  tokensUsed?: number;
  totalTokensUsed?: number;
  error?: string;
  inputSummary?: string;
  outputSummary?: string;
}

// ─── Weather Data ─────────────────────────────────────────────────
export interface WeatherData {
  location: GeoLocation;
  timestamp: string;
  temperature: number; // Celsius
  feelsLike: number;
  humidity: number; // %
  windSpeed: number; // km/h
  windDirection: string;
  visibility: number; // km
  pressure: number; // hPa
  condition: string;
  conditionIcon: string;
  precipitation: number; // mm
  uvIndex: number;
  alerts: WeatherAlert[];
  forecast: WeatherForecastItem[];
}

export interface WeatherAlert {
  id: string;
  type: 'flood' | 'storm' | 'heatwave' | 'smog' | 'wind' | 'rain' | 'thunderstorm';
  severity: SeverityLevel;
  title: string;
  description: string;
  startTime: string;
  endTime: string;
  affectedAreas: string[];
}

export interface WeatherForecastItem {
  timestamp: string;
  temperature: number;
  condition: string;
  precipitation: number;
  windSpeed: number;
}

// ─── Traffic Data ─────────────────────────────────────────────────
export interface TrafficData {
  timestamp: string;
  region: string;
  overallCongestion: 'low' | 'moderate' | 'heavy' | 'severe' | 'gridlock';
  incidents: TrafficIncident[];
  routes: Route[];
  averageSpeed: number; // km/h
  delayMinutes: number;
}

export interface TrafficIncident {
  id: string;
  type: 'accident' | 'construction' | 'protest' | 'flooding' | 'road_closure' | 'breakdown';
  location: GeoLocation;
  description: string;
  severity: SeverityLevel;
  startTime: string;
  estimatedClearTime?: string;
  affectedRoads: string[];
  detour?: string;
}

export interface Route {
  id: string;
  name: string;
  origin: GeoLocation;
  destination: GeoLocation;
  distanceKm: number;
  normalDurationMinutes: number;
  currentDurationMinutes: number;
  congestionLevel: 'low' | 'moderate' | 'heavy' | 'severe' | 'gridlock';
  incidents: string[]; // incident IDs on this route
  waypoints?: GeoLocation[];
  isAlternate?: boolean;
}

// ─── Social Media ─────────────────────────────────────────────────
export interface SocialMediaPost {
  id: string;
  platform: 'twitter' | 'reddit' | 'facebook' | 'whatsapp' | 'local_news';
  author: string;
  authorHandle: string;
  content: string;
  language: 'en' | 'ur' | 'roman_urdu' | 'mixed';
  timestamp: string;
  location?: GeoLocation;
  locationMention?: string; // e.g. "G-10 Markaz"
  likes: number;
  shares: number;
  comments: number;
  mediaUrls?: string[];
  hashtags: string[];
  sentiment: 'negative' | 'neutral' | 'positive' | 'urgent';
  crisisRelevance: number; // 0-1
  verified: boolean;
}

// ─── Pipeline Status ──────────────────────────────────────────────
export type PipelineStatus = 'idle' | 'running' | 'completed' | 'error';

export interface PipelineRun {
  id: string;
  startedAt: string;
  completedAt?: string;
  status: PipelineStatus;
  currentAgent: AgentName | null;
  rawSignalCount: number;
  processedSignalCount: number;
  crisisDetected: boolean;
  crisisId?: string;
  actionPlanId?: string;
  simulationId?: string;
  traces: AgentTrace[];
  error?: string;
}

// ─── Firebase User ────────────────────────────────────────────────
export interface AlertIQUser {
  uid: string;
  id?: string; // Alias for uid, used in some contexts
  email: string;
  displayName: string;
  role: 'admin' | 'operator' | 'citizen';
  lastLogin: string;
  createdAt: string;
}

// ─── Mock Scenario ────────────────────────────────────────────────
export type MockScenario = 'flood' | 'heatwave' | 'earthquake' | 'protest' | 'accident' | 'fire' | 'normal';

export interface ScenarioConfig {
  scenario: MockScenario;
  intensity: 'low' | 'medium' | 'high';
  location: GeoLocation;
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
}
