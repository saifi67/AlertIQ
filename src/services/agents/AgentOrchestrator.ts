/**
 * AgentOrchestrator — Main coordinator for the multi-agent pipeline
 * Runs Signal Ingestion → Crisis Detection → Action Planning → Simulation
 */

import type { AgentName } from "@/constants/crisisTypes";
import type { ActionPlan, AgentTrace, CrisisEvent, ProcessedSignal, RawSignal } from "@/services/agents/types";
import { useAgentStore } from "@/store/agentStore";
import { useCrisisStore } from "@/store/crisisStore";
import { ReportTicket, useReportStore } from "@/store/reportStore";
import { useSignalStore } from "@/store/signalStore";
import { ActionPlanningAgent } from "./ActionPlanningAgent";
import { CorroborationAgent } from "./CorroborationAgent";
import { CrisisDetectionAgent } from "./CrisisDetectionAgent";
import { SignalIngestionAgent } from "./SignalIngestionAgent";
import { SimulationAgent } from "./SimulationAgent";

// Agent pipeline order
const AGENT_SEQUENCE: AgentName[] = [
  "signal_ingestion",
  "crisis_detection",
  "action_planning",
  "simulation",
];

function generateTraceId(): string {
  return `trace-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createAgentTrace(
  agentName: AgentName,
  pipelineId: string,
): AgentTrace {
  return {
    id: generateTraceId(),
    agentName,
    pipelineId,
    startedAt: Date.now(),
    tokensUsed: 0,
    steps: [],
    status: "pending",
  };
}

export class AgentOrchestrator {
  private isRunning = false;

  /**
   * Run the full crisis analysis pipeline
   * @param rawSignals - Array of raw signals to process
   */
  async runFullPipeline(rawSignals: RawSignal[], clearStores = true): Promise<void> {
    if (this.isRunning) {
      console.warn("[Orchestrator] Pipeline already running");
      return;
    }

    this.isRunning = true;
    const agentStore = useAgentStore.getState();
    const signalStore = useSignalStore.getState();

    // Clear previous runs
    if (clearStores) {
      useCrisisStore.getState().clearAll();
      useSignalStore.getState().clearSignals();
    }

    // Start pipeline
    agentStore.startPipeline();
    const pipelineId = useAgentStore.getState().pipelineId!;

    // Add raw signals to store
    signalStore.addRawSignals(rawSignals);

    console.log(
      `\n🚨 [AlertIQ] Initiating CIRO Pipeline Run (ID: ${pipelineId})`,
    );
    console.log(
      `[AlertIQ] Ingesting ${rawSignals.length} raw signals for analysis...`,
    );

    try {
      // Stage 1: Signal Ingestion
      let processedSignals: ProcessedSignal[] = [];
      await this.runAgent("signal_ingestion", pipelineId, async (trace) => {
        const agent = new SignalIngestionAgent(pipelineId);
        const { signals, trace: agentTrace } =
          await agent.processSignals(rawSignals);

        trace.steps = agentTrace.steps;
        trace.tokensUsed = agentTrace.totalTokensUsed;

        processedSignals = signals;

        // Save to store
        useSignalStore.getState().addSignals(processedSignals);

        return { processedCount: processedSignals.length };
      });

      // Stage 2: Crisis Detection
      let detectedCrises: CrisisEvent[] = [];
      await this.runAgent("crisis_detection", pipelineId, async (trace) => {
        const agent = new CrisisDetectionAgent(pipelineId);
        const { crises, trace: agentTrace } =
          await agent.detectCrises(processedSignals);

        trace.steps = agentTrace.steps;
        trace.tokensUsed = agentTrace.totalTokensUsed;

        detectedCrises = crises;

        // Save to store
        crises.forEach((crisis) => {
          useCrisisStore.getState().addCrisis(crisis);
        });

        return { crisesDetected: crises.length };
      });

      // Stage 3: Action Planning
      const actionPlansList: ActionPlan[] = [];
      await this.runAgent("action_planning", pipelineId, async (trace) => {
        const agent = new ActionPlanningAgent(pipelineId);
        let totalActionsGenerated = 0;

        for (const crisis of detectedCrises) {
          if (crisis.status === "fake") {
            console.log(`[Orchestrator] Skipping action planning for FAKE crisis: ${crisis.title}`);
            continue;
          }
          const { plan, trace: agentTrace } =
            await agent.generateActionPlan(crisis);

          // Accumulate steps and tokens
          trace.steps.push(
            ...agentTrace.steps.map((step, idx) => ({
              ...step,
              step: trace.steps.length + idx + 1,
            })),
          );
          trace.tokensUsed =
            (trace.tokensUsed || 0) + (agentTrace.totalTokensUsed || 0);

          // Save to store
          useCrisisStore.getState().setActionPlan(crisis.id, plan);
          actionPlansList.push(plan);
          totalActionsGenerated += plan.actions.length;
        }

        return { actionsGenerated: totalActionsGenerated };
      });

      // Stage 4: Simulation
      await this.runAgent("simulation", pipelineId, async (trace) => {
        const agent = new SimulationAgent(pipelineId);
        let overallImprovementSum = 0;
        let validCrisisCount = 0;

        for (const crisis of detectedCrises) {
          if (crisis.status === "fake") {
            console.log(`[Orchestrator] Skipping simulation for FAKE crisis: ${crisis.title}`);
            continue;
          }
          // Find matching action plan by crisisId
          const plan = actionPlansList.find((p) => p.crisisId === crisis.id);
          if (!plan) continue;

          const { result, trace: agentTrace } = await agent.simulate(
            crisis,
            plan,
          );

          // Accumulate steps and tokens
          trace.steps.push(
            ...agentTrace.steps.map((step, idx) => ({
              ...step,
              step: trace.steps.length + idx + 1,
            })),
          );
          trace.tokensUsed =
            (trace.tokensUsed || 0) + (agentTrace.totalTokensUsed || 0);

          // Save to store
          useCrisisStore.getState().setSimulationResult(crisis.id, result);
          overallImprovementSum += result.outcomeMetrics.overallEffectiveness;
          validCrisisCount++;
        }

        const avgImprovement =
          validCrisisCount > 0
            ? Math.round(overallImprovementSum / validCrisisCount)
            : 0;
        return { improvement: avgImprovement };
      });

      // Complete pipeline
      agentStore.completePipeline();
      console.log(`\n🎉 [AlertIQ] CIRO Pipeline Run Successfully Completed!`);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      agentStore.failPipeline(errorMessage);
      console.error("[Orchestrator] Pipeline failed:", errorMessage);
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
    trace.status = "running";
    agentStore.addTrace(trace);

    console.log(`\n==================================================`);
    console.log(
      `🚀 [AgentOrchestrator] Starting Agent: ${agentName.toUpperCase()}`,
    );
    console.log(`==================================================`);

    try {
      const result = await executor(trace);
      trace.status = "completed";
      trace.completedAt = Date.now();
      trace.duration = Number(trace.completedAt) - Number(trace.startedAt);

      console.log(
        `✅ [AgentOrchestrator] Completed Agent: ${agentName.toUpperCase()} in ${trace.duration}ms`,
      );
      console.log(`📊 Result: ${JSON.stringify(result)}`);
      console.log(
        `🧠 Tokens Used: ${trace.tokensUsed || 0} | Steps Taken: ${trace.steps.length}`,
      );

      agentStore.updateTrace(trace.id, {
        status: "completed",
        completedAt: trace.completedAt,
        duration: trace.duration,
        steps: trace.steps,
        tokensUsed: trace.tokensUsed,
      });

      agentStore.completeAgent(agentName);
    } catch (error) {
      trace.status = "error";
      trace.error = error instanceof Error ? error.message : "Unknown error";

      console.error(
        `❌ [AgentOrchestrator] Failed Agent: ${agentName.toUpperCase()}`,
      );
      console.error(`❌ Error Details:`, trace.error);

      agentStore.updateTrace(trace.id, {
        status: "error",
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

    await this.runAgent("crisis_detection", pipelineId, async (trace) => {
      trace.steps.push({
        step: 1,
        action: "DETECT",
        title: "Analyzing existing signals for crisis patterns",
        input: "Existing processed signals",
        output: "Detection complete",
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

    await this.runAgent("simulation", pipelineId, async (trace) => {
      trace.steps.push({
        step: 1,
        action: "SIMULATE",
        title: "Running standalone simulation",
        input: "Existing action plan",
        output: "Simulation complete",
        timestamp: new Date().toISOString(),
        durationMs: 2000,
      });
      await this.delay(2000);
      trace.tokensUsed = 1500;
      return {};
    });

    agentStore.completePipeline();
  }

  /**
   * Run the citizen verification pipeline
   */
  async verifyUserReport(ticket: ReportTicket): Promise<void> {
    const agentStore = useAgentStore.getState();
    const reportStore = useReportStore.getState();

    agentStore.startPipeline();
    const pipelineId = agentStore.pipelineId!;

    reportStore.updateReport(ticket.id, {
      pipelineId,
      verificationStage: "classifying",
    });

    console.log(
      `\n🚨 [AlertIQ] Initiating Report Verification (Ticket: ${ticket.id})`,
    );

    try {
      await this.runAgent("crisis_detection", pipelineId, async (trace) => {
        const agent = new CorroborationAgent(pipelineId);
        const result = await agent.verify(ticket);

        trace.steps = result.trace.steps;
        trace.tokensUsed = result.trace.tokensUsed;

        // Update Ticket
        reportStore.updateReport(ticket.id, {
          status: result.verdict,
          confidence: result.confidence,
          reasoning: result.reasoning,
          coordinates: result.coordinates,
          verificationStage: result.verdict,
          evidence: result.trace.steps.map(
            (step) => `${step.title ?? step.action}: ${step.output}`,
          ),
        });

        // If corroborated, escalate to Crisis Store!
        if (result.verdict === "corroborated") {
          reportStore.updateReport(ticket.id, {
            verificationStage: "corroborated",
          });
          useCrisisStore.getState().addCrisis({
            id: `crisis-corrob-${ticket.id}`,
            type: ticket.category,
            title: `Verified: ${ticket.category.toUpperCase()} at ${ticket.location}`,
            description: ticket.description,
            severity: ticket.severity as any,
            location: {
              latitude: result.coordinates?.latitude ?? 33.6844,
              longitude: result.coordinates?.longitude ?? 73.0479,
              name: ticket.location,
            },
            affectedArea: {
              sectors: [ticket.location],
              radiusKm: 2,
              estimatedPopulation: 5000,
            },
            confidence: result.confidence,
            startTime: new Date().toISOString(),
            status: "active",
            signals: [],
            signalCount: 1,
            lastUpdated: new Date().toISOString(),
            explanation: result.reasoning,
            tags: [ticket.category, "user_report"],
          });
        }

        return result;
      });

      agentStore.completePipeline();
    } catch (error) {
      console.error("[Orchestrator] Verification failed:", error);
      reportStore.updateReport(ticket.id, {
        status: "unverified",
        reasoning: "Verification failed due to system error.",
      });
      agentStore.failPipeline("Verification failed");
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

// Singleton instance
export const orchestrator = new AgentOrchestrator();
