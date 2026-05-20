/**
 * AlertIQ CIRO — Crisis State Store (Zustand)
 * Manages active crises, selected crisis, and simulation results.
 */

import { create } from 'zustand';
import type { CrisisEvent, SimulationResult, ActionPlan } from '@/services/agents/types';

interface CrisisState {
  // ─── State ────────────────────────────────────────────────
  activeCrises: CrisisEvent[];
  selectedCrisis: CrisisEvent | null;
  simulationResults: Record<string, SimulationResult>; // keyed by crisisId
  actionPlans: Record<string, ActionPlan>; // keyed by crisisId

  // ─── Actions ──────────────────────────────────────────────
  addCrisis: (crisis: CrisisEvent) => void;
  selectCrisis: (crisis: CrisisEvent | null) => void;
  updateCrisis: (id: string, updates: Partial<CrisisEvent>) => void;
  removeCrisis: (id: string) => void;
  setActionPlan: (crisisId: string, plan: ActionPlan) => void;
  setSimulationResult: (crisisId: string, result: SimulationResult) => void;
  clearAll: () => void;
}

export const useCrisisStore = create<CrisisState>((set, get) => ({
  // ─── Initial State ──────────────────────────────────────────
  activeCrises: [],
  selectedCrisis: null,
  simulationResults: {},
  actionPlans: {},

  // ─── Actions ────────────────────────────────────────────────

  addCrisis: (crisis) =>
    set((state) => {
      // Don't add duplicates
      const exists = state.activeCrises.some((c) => c.id === crisis.id);
      if (exists) {
        return {
          activeCrises: state.activeCrises.map((c) =>
            c.id === crisis.id ? { ...c, ...crisis, lastUpdated: new Date().toISOString() } : c,
          ),
        };
      }
      return {
        activeCrises: [crisis, ...state.activeCrises],
      };
    }),

  selectCrisis: (crisis) =>
    set({ selectedCrisis: crisis }),

  updateCrisis: (id, updates) =>
    set((state) => {
      const updated = state.activeCrises.map((c) =>
        c.id === id ? { ...c, ...updates, lastUpdated: new Date().toISOString() } : c,
      );
      const selectedUpdated =
        state.selectedCrisis?.id === id
          ? { ...state.selectedCrisis, ...updates, lastUpdated: new Date().toISOString() }
          : state.selectedCrisis;

      return {
        activeCrises: updated,
        selectedCrisis: selectedUpdated,
      };
    }),

  removeCrisis: (id) =>
    set((state) => ({
      activeCrises: state.activeCrises.filter((c) => c.id !== id),
      selectedCrisis: state.selectedCrisis?.id === id ? null : state.selectedCrisis,
    })),

  setActionPlan: (crisisId, plan) =>
    set((state) => ({
      actionPlans: {
        ...state.actionPlans,
        [crisisId]: plan,
      },
    })),

  setSimulationResult: (crisisId, result) =>
    set((state) => ({
      simulationResults: {
        ...state.simulationResults,
        [crisisId]: result,
      },
    })),

  clearAll: () =>
    set({
      activeCrises: [],
      selectedCrisis: null,
      simulationResults: {},
      actionPlans: {},
    }),
}));
