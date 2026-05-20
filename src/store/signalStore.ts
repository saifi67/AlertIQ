/**
 * AlertIQ CIRO — Signal Feed Store (Zustand)
 * Manages processed signals, raw signals, and source status.
 */

import { create } from 'zustand';
import type { ProcessedSignal, RawSignal } from '@/services/agents/types';
import type { SignalSource } from '@/constants/crisisTypes';

interface SignalState {
  // ─── State ────────────────────────────────────────────────
  signals: ProcessedSignal[];
  rawSignals: RawSignal[];
  sourceStatus: Record<SignalSource, boolean>;
  lastUpdated: string | null;

  // ─── Actions ──────────────────────────────────────────────
  addSignal: (signal: ProcessedSignal) => void;
  addSignals: (signals: ProcessedSignal[]) => void;
  addRawSignal: (signal: RawSignal) => void;
  addRawSignals: (signals: RawSignal[]) => void;
  setSourceStatus: (source: SignalSource, active: boolean) => void;
  clearSignals: () => void;
  removeSignal: (id: string) => void;
}

export const useSignalStore = create<SignalState>((set) => ({
  // ─── Initial State ──────────────────────────────────────────
  signals: [],
  rawSignals: [],
  sourceStatus: {
    social_media: true,
    weather: true,
    traffic: true,
    user_report: true,
    news: true,
    emergency: true,
  },
  lastUpdated: null,

  // ─── Actions ────────────────────────────────────────────────

  addSignal: (signal) =>
    set((state) => {
      const exists = state.signals.some((s) => s.id === signal.id);
      if (exists) return state;
      return {
        signals: [signal, ...state.signals].slice(0, 500), // Keep max 500
        lastUpdated: new Date().toISOString(),
      };
    }),

  addSignals: (newSignals) =>
    set((state) => {
      const existingIds = new Set(state.signals.map((s) => s.id));
      const unique = newSignals.filter((s) => !existingIds.has(s.id));
      return {
        signals: [...unique, ...state.signals].slice(0, 500),
        lastUpdated: new Date().toISOString(),
      };
    }),

  addRawSignal: (signal) =>
    set((state) => {
      const exists = state.rawSignals.some((s) => s.id === signal.id);
      if (exists) return state;
      return {
        rawSignals: [signal, ...state.rawSignals].slice(0, 500),
      };
    }),

  addRawSignals: (signals) =>
    set((state) => {
      const existingIds = new Set(state.rawSignals.map((s) => s.id));
      const unique = signals.filter((s) => !existingIds.has(s.id));
      return {
        rawSignals: [...unique, ...state.rawSignals].slice(0, 500),
      };
    }),

  setSourceStatus: (source, active) =>
    set((state) => ({
      sourceStatus: {
        ...state.sourceStatus,
        [source]: active,
      },
    })),

  clearSignals: () =>
    set({
      signals: [],
      rawSignals: [],
      lastUpdated: null,
    }),

  removeSignal: (id) =>
    set((state) => ({
      signals: state.signals.filter((s) => s.id !== id),
    })),
}));
