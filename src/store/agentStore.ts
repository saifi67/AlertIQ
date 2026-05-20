/**
 * Agent Store — Zustand state for AI agent pipeline
 */

import { create } from 'zustand';
import type { AgentTrace, PipelineStatus } from '@/services/agents/types';
import type { AgentName } from '@/constants/crisisTypes';

interface AgentState {
  pipelineStatus: PipelineStatus;
  pipelineId: string | null;
  currentAgent: AgentName | null;
  completedAgents: AgentName[];
  traces: AgentTrace[];
  lastError: string | null;

  // Actions
  startPipeline: () => void;
  setCurrentAgent: (agent: AgentName) => void;
  completeAgent: (agent: AgentName) => void;
  addTrace: (trace: AgentTrace) => void;
  updateTrace: (traceId: string, updates: Partial<AgentTrace>) => void;
  completePipeline: () => void;
  failPipeline: (error: string) => void;
  resetPipeline: () => void;
}

export const useAgentStore = create<AgentState>((set) => ({
  pipelineStatus: 'idle',
  pipelineId: null,
  currentAgent: null,
  completedAgents: [],
  traces: [],
  lastError: null,

  startPipeline: () =>
    set({
      pipelineStatus: 'running',
      pipelineId: `PLN-${Date.now()}`,
      currentAgent: null,
      completedAgents: [],
      traces: [],
      lastError: null,
    }),

  setCurrentAgent: (agent) =>
    set({ currentAgent: agent }),

  completeAgent: (agent) =>
    set((state) => ({
      completedAgents: [...state.completedAgents, agent],
    })),

  addTrace: (trace) =>
    set((state) => ({
      traces: [...state.traces, trace],
    })),

  updateTrace: (traceId, updates) =>
    set((state) => ({
      traces: state.traces.map((t) =>
        t.id === traceId ? { ...t, ...updates } : t
      ),
    })),

  completePipeline: () =>
    set({
      pipelineStatus: 'completed',
      currentAgent: null,
    }),

  failPipeline: (error) =>
    set({
      pipelineStatus: 'error',
      currentAgent: null,
      lastError: error,
    }),

  resetPipeline: () =>
    set({
      pipelineStatus: 'idle',
      pipelineId: null,
      currentAgent: null,
      completedAgents: [],
      traces: [],
      lastError: null,
    }),
}));
