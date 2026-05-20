/**
 * AlertIQ CIRO — Firestore Collections Service
 * CRUD operations for: crises, signals, actions, traces, users, reports
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  Timestamp,
  DocumentData,
  QueryConstraint,
  Unsubscribe,
} from 'firebase/firestore';
import { getFirebaseDb } from './config';
import type {
  CrisisEvent,
  ProcessedSignal,
  ActionPlan,
  AgentTrace,
  AlertIQUser,
  SimulationResult,
} from '@/services/agents/types';

// ─── Collection Names ─────────────────────────────────────────────
const COLLECTIONS = {
  crises: 'crises',
  signals: 'signals',
  actions: 'actions',
  traces: 'traces',
  users: 'users',
  reports: 'reports',
  simulations: 'simulations',
} as const;

// ─── Helper: serialize dates ──────────────────────────────────────
function serializeForFirestore(obj: Record<string, unknown>): Record<string, unknown> {
  const serialized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value instanceof Date) {
      serialized[key] = value.toISOString();
    } else if (Array.isArray(value)) {
      serialized[key] = value.map((item) =>
        typeof item === 'object' && item !== null
          ? serializeForFirestore(item as Record<string, unknown>)
          : item,
      );
    } else if (typeof value === 'object' && value !== null) {
      serialized[key] = serializeForFirestore(value as Record<string, unknown>);
    } else {
      serialized[key] = value;
    }
  }
  return serialized;
}

// ═══════════════════════════════════════════════════════════════════
// CRISES
// ═══════════════════════════════════════════════════════════════════

export async function addCrisis(crisis: CrisisEvent): Promise<string> {
  const db = getFirebaseDb();
  const ref = doc(collection(db, COLLECTIONS.crises), crisis.id);
  await setDoc(ref, serializeForFirestore(crisis as unknown as Record<string, unknown>));
  return crisis.id;
}

export async function getCrisis(id: string): Promise<CrisisEvent | null> {
  const db = getFirebaseDb();
  const snap = await getDoc(doc(db, COLLECTIONS.crises, id));
  return snap.exists() ? (snap.data() as CrisisEvent) : null;
}

export async function getAllCrises(maxResults = 50): Promise<CrisisEvent[]> {
  const db = getFirebaseDb();
  const q = query(
    collection(db, COLLECTIONS.crises),
    orderBy('lastUpdated', 'desc'),
    limit(maxResults),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as CrisisEvent);
}

export async function updateCrisis(id: string, data: Partial<CrisisEvent>): Promise<void> {
  const db = getFirebaseDb();
  await updateDoc(
    doc(db, COLLECTIONS.crises, id),
    serializeForFirestore(data as Record<string, unknown>),
  );
}

export function subscribeToCrises(
  callback: (crises: CrisisEvent[]) => void,
  maxResults = 20,
): Unsubscribe {
  const db = getFirebaseDb();
  const q = query(
    collection(db, COLLECTIONS.crises),
    orderBy('lastUpdated', 'desc'),
    limit(maxResults),
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => d.data() as CrisisEvent));
  });
}

// ═══════════════════════════════════════════════════════════════════
// SIGNALS
// ═══════════════════════════════════════════════════════════════════

export async function addSignal(signal: ProcessedSignal): Promise<string> {
  const db = getFirebaseDb();
  const ref = doc(collection(db, COLLECTIONS.signals), signal.id);
  await setDoc(ref, serializeForFirestore(signal as unknown as Record<string, unknown>));
  return signal.id;
}

export async function getSignalsBySource(
  source: string,
  maxResults = 50,
): Promise<ProcessedSignal[]> {
  const db = getFirebaseDb();
  const q = query(
    collection(db, COLLECTIONS.signals),
    where('source', '==', source),
    orderBy('timestamp', 'desc'),
    limit(maxResults),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as ProcessedSignal);
}

export async function getRecentSignals(maxResults = 100): Promise<ProcessedSignal[]> {
  const db = getFirebaseDb();
  const q = query(
    collection(db, COLLECTIONS.signals),
    orderBy('timestamp', 'desc'),
    limit(maxResults),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as ProcessedSignal);
}

export function subscribeToSignals(
  callback: (signals: ProcessedSignal[]) => void,
  maxResults = 50,
): Unsubscribe {
  const db = getFirebaseDb();
  const q = query(
    collection(db, COLLECTIONS.signals),
    orderBy('timestamp', 'desc'),
    limit(maxResults),
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => d.data() as ProcessedSignal));
  });
}

// ═══════════════════════════════════════════════════════════════════
// ACTION PLANS
// ═══════════════════════════════════════════════════════════════════

export async function addActionPlan(plan: ActionPlan): Promise<string> {
  const db = getFirebaseDb();
  const ref = doc(collection(db, COLLECTIONS.actions), plan.id);
  await setDoc(ref, serializeForFirestore(plan as unknown as Record<string, unknown>));
  return plan.id;
}

export async function getActionPlan(id: string): Promise<ActionPlan | null> {
  const db = getFirebaseDb();
  const snap = await getDoc(doc(db, COLLECTIONS.actions, id));
  return snap.exists() ? (snap.data() as ActionPlan) : null;
}

export async function getActionPlansForCrisis(crisisId: string): Promise<ActionPlan[]> {
  const db = getFirebaseDb();
  const q = query(
    collection(db, COLLECTIONS.actions),
    where('crisisId', '==', crisisId),
    orderBy('createdAt', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as ActionPlan);
}

// ═══════════════════════════════════════════════════════════════════
// TRACES
// ═══════════════════════════════════════════════════════════════════

export async function addTrace(trace: AgentTrace): Promise<string> {
  const db = getFirebaseDb();
  const ref = doc(collection(db, COLLECTIONS.traces), trace.id);
  await setDoc(ref, serializeForFirestore(trace as unknown as Record<string, unknown>));
  return trace.id;
}

export async function getTracesForSession(sessionId: string): Promise<AgentTrace[]> {
  const db = getFirebaseDb();
  const q = query(
    collection(db, COLLECTIONS.traces),
    where('sessionId', '==', sessionId),
    orderBy('startedAt', 'asc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as AgentTrace);
}

export async function getRecentTraces(maxResults = 50): Promise<AgentTrace[]> {
  const db = getFirebaseDb();
  const q = query(
    collection(db, COLLECTIONS.traces),
    orderBy('startedAt', 'desc'),
    limit(maxResults),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as AgentTrace);
}

// ═══════════════════════════════════════════════════════════════════
// USERS
// ═══════════════════════════════════════════════════════════════════

export async function setUserDocument(user: AlertIQUser): Promise<void> {
  const db = getFirebaseDb();
  await setDoc(doc(db, COLLECTIONS.users, user.uid), serializeForFirestore(user as unknown as Record<string, unknown>), {
    merge: true,
  });
}

export async function getUserDocument(uid: string): Promise<AlertIQUser | null> {
  const db = getFirebaseDb();
  const snap = await getDoc(doc(db, COLLECTIONS.users, uid));
  return snap.exists() ? (snap.data() as AlertIQUser) : null;
}

// ═══════════════════════════════════════════════════════════════════
// REPORTS
// ═══════════════════════════════════════════════════════════════════

export interface CrisisReport {
  id: string;
  crisisId: string;
  title: string;
  summary: string;
  generatedAt: string;
  actionPlanId: string;
  simulationId?: string;
  metrics: Record<string, unknown>;
}

export async function addReport(report: CrisisReport): Promise<string> {
  const db = getFirebaseDb();
  const ref = doc(collection(db, COLLECTIONS.reports), report.id);
  await setDoc(ref, serializeForFirestore(report as unknown as Record<string, unknown>));
  return report.id;
}

export async function getReportsForCrisis(crisisId: string): Promise<CrisisReport[]> {
  const db = getFirebaseDb();
  const q = query(
    collection(db, COLLECTIONS.reports),
    where('crisisId', '==', crisisId),
    orderBy('generatedAt', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as CrisisReport);
}

// ═══════════════════════════════════════════════════════════════════
// SIMULATIONS
// ═══════════════════════════════════════════════════════════════════

export async function addSimulation(result: SimulationResult): Promise<string> {
  const db = getFirebaseDb();
  const ref = doc(collection(db, COLLECTIONS.simulations), result.id);
  await setDoc(ref, serializeForFirestore(result as unknown as Record<string, unknown>));
  return result.id;
}

export async function getSimulation(id: string): Promise<SimulationResult | null> {
  const db = getFirebaseDb();
  const snap = await getDoc(doc(db, COLLECTIONS.simulations, id));
  return snap.exists() ? (snap.data() as SimulationResult) : null;
}

export async function getSimulationsForCrisis(crisisId: string): Promise<SimulationResult[]> {
  const db = getFirebaseDb();
  const q = query(
    collection(db, COLLECTIONS.simulations),
    where('crisisId', '==', crisisId),
    orderBy('startedAt', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as SimulationResult);
}
