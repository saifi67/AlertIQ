/**
 * AgentOrchestrator — Main coordinator for the multi-agent pipeline
 * Runs Signal Ingestion → Crisis Detection → Action Planning → Simulation
 */

import { useAgentStore } from '@/store/agentStore';
import type { AgentTrace, PipelineStatus } from '@/services/agents/types';
import type { AgentName } from '@/constants/crisisTypes';
import { useCrisisStore } from '@/store/crisisStore';
import { useSignalStore } from '@/store/signalStore';
import type { RawSignal } from '@/services/agents/types';

// Agent pipeline order
const AGENT_SEQUENCE: AgentName[] = [
  'signal_ingestion',
  'crisis_detection',
  'action_planning',
  'simulation',
];

function generateTraceId(): string {
  return `trace-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createAgentTrace(agentName: AgentName, pipelineId: string): AgentTrace {
  return {
    id: generateTraceId(),
    agentName,
    pipelineId,
    startedAt: Date.now(),
    tokensUsed: 0,
    steps: [],
    status: 'pending',
  };
}

export class AgentOrchestrator {
  private isRunning = false;

  /**
   * Run the full crisis analysis pipeline
   * @param rawSignals - Array of raw signals to process
   */
  async runFullPipeline(rawSignals: RawSignal[]): Promise<void> {
    if (this.isRunning) {
      console.warn('[Orchestrator] Pipeline already running');
      return;
    }

    this.isRunning = true;
    const agentStore = useAgentStore.getState();
    const signalStore = useSignalStore.getState();

    // Start pipeline
    agentStore.startPipeline();
    const pipelineId = useAgentStore.getState().pipelineId!;

    // Add raw signals to store
    signalStore.addRawSignals(rawSignals);

    try {
      // Stage 1: Signal Ingestion
      await this.runAgent('signal_ingestion', pipelineId, async (trace) => {
        trace.steps.push({
          step: 1,
          action: 'RECEIVE',
          title: `Received ${rawSignals.length} raw signals`,
          input: JSON.stringify(rawSignals.map(s => s.source)),
          output: `Queue: ${rawSignals.length} signals pending`,
          timestamp: new Date().toISOString(),
          durationMs: 100,
        });

        // Simulate processing
        await this.delay(800);

        trace.steps.push({
          step: 2,
          action: 'PROCESS',
          title: 'Normalized and classified signals',
          input: `${rawSignals.length} signals`,
          output: `${rawSignals.length} signals processed, entities extracted`,
          timestamp: new Date().toISOString(),
          durationMs: 700,
        });

        trace.tokensUsed = 1250;
        return { processedCount: rawSignals.length };
      });

      // Stage 2: Crisis Detection
      await this.runAgent('crisis_detection', pipelineId, async (trace) => {
        trace.steps.push({
          step: 1,
          action: 'CLUSTER',
          title: 'Clustering signals by location',
          input: `${rawSignals.length} processed signals`,
          output: 'Identified 3 clusters',
          timestamp: new Date().toISOString(),
          durationMs: 300,
        });

        await this.delay(1200);

        trace.steps.push({
          step: 2,
          action: 'DETECT',
          title: 'Crisis events detected',
          input: '3 signal clusters',
          output: '3 crisis events detected with confidence > 0.75',
          timestamp: new Date().toISOString(),
          durationMs: 900,
        });

        trace.tokensUsed = 2100;
        return { crisesDetected: 3 };
      });

      // Stage 3: Action Planning
      await this.runAgent('action_planning', pipelineId, async (trace) => {
        trace.steps.push({
          step: 1,
          action: 'PLAN',
          title: 'Generating response actions',
          input: '3 crisis events',
          output: '12 coordinated actions generated',
          timestamp: new Date().toISOString(),
          durationMs: 500,
        });

        await this.delay(1000);

        trace.steps.push({
          step: 2,
          action: 'OPTIMIZE',
          title: 'Optimizing action priorities',
          input: '12 actions',
          output: 'Actions prioritized: 4 critical, 5 high, 3 medium',
          timestamp: new Date().toISOString(),
          durationMs: 500,
        });

        trace.tokensUsed = 1800;
        return { actionsGenerated: 12 };
      });

      // Stage 4: Simulation
      await this.runAgent('simulation', pipelineId, async (trace) => {
        trace.steps.push({
          step: 1,
          action: 'SIMULATE',
          title: 'Simulating response execution',
          input: '12 coordinated actions',
          output: 'Simulation running...',
          timestamp: new Date().toISOString(),
          durationMs: 1000,
        });

        await this.delay(1500);

        trace.steps.push({
          step: 2,
          action: 'EVALUATE',
          title: 'Computing outcome metrics',
          input: 'Simulation results',
          output: '63% overall improvement projected',
          timestamp: new Date().toISOString(),
          durationMs: 500,
        });

        trace.tokensUsed = 1500;
        return { improvement: 63 };
      });

      // Complete pipeline
      agentStore.completePipeline();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      agentStore.failPipeline(errorMessage);
      console.error('[Orchestrator] Pipeline failed:', errorMessage);
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Run a single agent in the pipeline
   */
  private async runAgent(
    agentName: AgentName,
    pipelineId: string,
    executor: (trace: AgentTrace) => Promise<any>,
  ): Promise<void> {
    const agentStore = useAgentStore.getState();
    const trace = createAgentTrace(agentName, pipelineId);

    // Set current agent and add trace
    agentStore.setCurrentAgent(agentName);
    trace.status = 'running';
    agentStore.addTrace(trace);

    try {
      const result = await executor(trace);
      trace.status = 'completed';
      trace.completedAt = Date.now();
      trace.duration = Number(trace.completedAt) - Number(trace.startedAt);

      agentStore.updateTrace(trace.id, {
        status: 'completed',
        completedAt: trace.completedAt,
        duration: trace.duration,
        steps: trace.steps,
        tokensUsed: trace.tokensUsed,
      });

      agentStore.completeAgent(agentName);
    } catch (error) {
      trace.status = 'error';
      trace.error = error instanceof Error ? error.message : 'Unknown error';

      agentStore.updateTrace(trace.id, {
        status: 'error',
        error: trace.error,
      });

      throw error;
    }
  }

  /**
   * Run only the detection phase (skip ingestion)
   */
  async runDetectionOnly(): Promise<void> {
    const agentStore = useAgentStore.getState();
    agentStore.startPipeline();
    const pipelineId = useAgentStore.getState().pipelineId!;

    await this.runAgent('crisis_detection', pipelineId, async (trace) => {
      trace.steps.push({
        step: 1,
        action: 'DETECT',
        title: 'Analyzing existing signals for crisis patterns',
        input: 'Existing processed signals',
        output: 'Detection complete',
        timestamp: new Date().toISOString(),
        durationMs: 1500,
      });
      await this.delay(1500);
      trace.tokensUsed = 2100;
      return {};
    });

    agentStore.completePipeline();
  }

  /**
   * Run only the simulation phase
   */
  async runSimulationOnly(): Promise<void> {
    const agentStore = useAgentStore.getState();
    agentStore.startPipeline();
    const pipelineId = useAgentStore.getState().pipelineId!;

    await this.runAgent('simulation', pipelineId, async (trace) => {
      trace.steps.push({
        step: 1,
        action: 'SIMULATE',
        title: 'Running standalone simulation',
        input: 'Existing action plan',
        output: 'Simulation complete',
        timestamp: new Date().toISOString(),
        durationMs: 2000,
      });
      await this.delay(2000);
      trace.tokensUsed = 1500;
      return {};
    });

    agentStore.completePipeline();
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

// Singleton instance
export const orchestrator = new AgentOrchestrator();
