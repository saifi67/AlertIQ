/**
 * AlertIQ CIRO — Simulation Agent
 * Simulates the execution of an ActionPlan step-by-step,
 * generates before/after metrics, creates emergency tickets, and simulated alerts.
 */

import { createEmergencyDispatch } from '@/services/api/emergencyApi';
import { promptWithSchema } from '@/services/api/geminiApi';
import { Type } from '@google/genai';
import type {
  ActionPlan,
  CrisisEvent,
  SimulationResult,
  SimulationTimelineStep,
  OutcomeMetrics,
  BeforeAfterScenario,
  EmergencyTicket,
  SimulatedAlert,
  AgentTrace,
  AgentTraceStep,
} from './types';

// ─── Gemini Schema ───────────────────────────────────────────────

const simResultSchema = {
  type: Type.OBJECT,
  properties: {
    responseTimeMinutes: { type: Type.INTEGER },
    populationProtected: { type: Type.INTEGER },
    roadsCleared: { type: Type.INTEGER },
    emergencyUnitsDeployed: { type: Type.INTEGER },
    estimatedDamagePrevented: { type: Type.STRING },
    casualtiesAverted: { type: Type.INTEGER },
    overallEffectiveness: { type: Type.INTEGER },
    beforeAfterScenarios: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          metric: { type: Type.STRING },
          before: { type: Type.STRING },
          after: { type: Type.STRING },
          improvement: { type: Type.STRING },
          icon: { type: Type.STRING }
        },
        required: ['metric', 'before', 'after', 'improvement', 'icon']
      }
    },
    simulatedAlerts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING },
          message: { type: Type.STRING },
          messageUrdu: { type: Type.STRING },
          targetArea: { type: Type.STRING },
          recipientCount: { type: Type.INTEGER }
        },
        required: ['type', 'message', 'messageUrdu', 'targetArea', 'recipientCount']
      }
    },
    timeline: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          agentName: { type: Type.STRING },
          action: { type: Type.STRING },
          detail: { type: Type.STRING },
          status: { type: Type.STRING }
        },
        required: ['agentName', 'action', 'detail', 'status']
      }
    },
    overallScore: { type: Type.INTEGER },
    summary: { type: Type.STRING }
  },
  required: [
    'responseTimeMinutes',
    'populationProtected',
    'roadsCleared',
    'emergencyUnitsDeployed',
    'estimatedDamagePrevented',
    'casualtiesAverted',
    'overallEffectiveness',
    'beforeAfterScenarios',
    'simulatedAlerts',
    'timeline',
    'overallScore',
    'summary'
  ]
};

// ─── Metrics Generation (Fallback) ───────────────────────────────

function generateMetrics(crisis: CrisisEvent, plan: ActionPlan): OutcomeMetrics {
  const actionCount = plan.actions.length;
  const immediateActions = plan.actions.filter((a) => a.priority === 'immediate').length;
  const hasMedical = plan.actions.some((a) => a.category === 'medical_response' || a.category === 'emergency_dispatch');
  const hasEvacuation = plan.actions.some((a) => a.category === 'evacuation' || a.category === 'shelter_activation');

  // Response time based on immediate actions count
  const responseTimeMinutes = Math.max(5, 20 - immediateActions * 3);

  // Population protected
  const populationProtected = Math.round(
    crisis.affectedArea.estimatedPopulation * (0.6 + actionCount * 0.04),
  );

  // Roads cleared based on traffic-related actions
  const trafficActions = plan.actions.filter((a) => a.category === 'traffic_rerouting').length;
  const roadsCleared = Math.min(8, trafficActions * 2 + 1);

  // Emergency units
  const dispatchActions = plan.actions.filter(
    (a) => a.category === 'emergency_dispatch' || a.category === 'medical_response',
  ).length;
  const emergencyUnitsDeployed = Math.min(15, dispatchActions * 3 + 2);

  // Damage prevented (in PKR)
  const baseDamage = crisis.severity === 'critical' ? 5 : crisis.severity === 'high' ? 3 : 1.5;
  const preventionFactor = 0.3 + actionCount * 0.05;
  const damagePrevented = (baseDamage * preventionFactor).toFixed(1);

  // Casualties averted
  const casualtiesAverted = hasMedical
    ? Math.round(3 + crisis.affectedArea.estimatedPopulation * 0.0001)
    : Math.round(1 + crisis.affectedArea.estimatedPopulation * 0.00005);

  // Overall effectiveness
  const effectiveness = Math.min(
    95,
    50 + immediateActions * 5 + actionCount * 3 + (hasMedical ? 10 : 0) + (hasEvacuation ? 8 : 0),
  );

  return {
    responseTimeMinutes,
    populationProtected,
    roadsCleared,
    emergencyUnitsDeployed,
    estimatedDamagePrevented: `PKR ${damagePrevented} Crore`,
    casualtiesAverted,
    overallEffectiveness: effectiveness,
  };
}

// ─── Before/After Scenarios (Fallback) ────────────────────────────

function generateBeforeAfter(crisis: CrisisEvent, metrics: OutcomeMetrics): BeforeAfterScenario[] {
  const scenarios: BeforeAfterScenario[] = [
    {
      metric: 'Emergency Response Time',
      before: '45+ minutes (no coordinated response)',
      after: `${metrics.responseTimeMinutes} minutes (AI-coordinated dispatch)`,
      improvement: `${Math.round(((45 - metrics.responseTimeMinutes) / 45) * 100)}% faster`,
      icon: 'time',
    },
    {
      metric: 'Population Protected',
      before: `${Math.round(crisis.affectedArea.estimatedPopulation * 0.2).toLocaleString()} (self-evacuation only)`,
      after: `${metrics.populationProtected.toLocaleString()} (coordinated alerts + evacuation)`,
      improvement: `${Math.round((metrics.populationProtected / crisis.affectedArea.estimatedPopulation) * 100)}% coverage`,
      icon: 'people',
    },
    {
      metric: 'Road Network',
      before: `${Math.round(metrics.roadsCleared * 1.5)} roads blocked, no diversions`,
      after: `${metrics.roadsCleared} roads cleared, diversions active`,
      improvement: `${metrics.roadsCleared} roads reopened`,
      icon: 'car',
    },
    {
      metric: 'Emergency Units',
      before: '2-3 units (standard patrol only)',
      after: `${metrics.emergencyUnitsDeployed} units deployed (surge response)`,
      improvement: `${metrics.emergencyUnitsDeployed - 2}x additional units`,
      icon: 'medkit',
    },
    {
      metric: 'Estimated Damage',
      before: `PKR ${(parseFloat(metrics.estimatedDamagePrevented.replace(/[^0-9.]/g, '')) * 2.5).toFixed(1)} Crore potential`,
      after: `${metrics.estimatedDamagePrevented} prevented`,
      improvement: `${metrics.estimatedDamagePrevented} saved`,
      icon: 'cash',
    },
    {
      metric: 'Casualties',
      before: `${metrics.casualtiesAverted + Math.round(metrics.casualtiesAverted * 0.3)} projected without intervention`,
      after: `${metrics.casualtiesAverted} averted through rapid response`,
      improvement: `${metrics.casualtiesAverted} lives protected`,
      icon: 'heart',
    },
  ];

  return scenarios;
}

// ─── Timeline Generation (Fallback) ──────────────────────────────

function generateTimeline(plan: ActionPlan): SimulationTimelineStep[] {
  const now = new Date();
  const steps: SimulationTimelineStep[] = [];
  let minuteOffset = 0;

  // Orchestrator starts
  steps.push({
    timestamp: new Date(now.getTime() + minuteOffset * 60000).toISOString(),
    agentName: 'orchestrator',
    action: 'Pipeline initiated',
    detail: 'Crisis response pipeline activated. All agents coordinated.',
    status: 'completed',
  });
  minuteOffset += 1;

  // Signal ingestion
  steps.push({
    timestamp: new Date(now.getTime() + minuteOffset * 60000).toISOString(),
    agentName: 'signal_ingestion',
    action: 'Signals processed',
    detail: 'Raw signals classified, normalized, and geolocated.',
    status: 'completed',
  });
  minuteOffset += 2;

  // Crisis detection
  steps.push({
    timestamp: new Date(now.getTime() + minuteOffset * 60000).toISOString(),
    agentName: 'crisis_detection',
    action: 'Crisis confirmed',
    detail: 'Signal clusters analyzed. Crisis event confirmed and classified.',
    status: 'completed',
  });
  minuteOffset += 1;

  // Action planning
  steps.push({
    timestamp: new Date(now.getTime() + minuteOffset * 60000).toISOString(),
    agentName: 'action_planning',
    action: 'Action plan generated',
    detail: `${plan.actions.length} response actions planned across ${new Set(plan.actions.map((a) => a.category)).size} categories.`,
    status: 'completed',
  });
  minuteOffset += 1;

  // Simulation of each action
  for (const action of plan.actions) {
    steps.push({
      timestamp: new Date(now.getTime() + minuteOffset * 60000).toISOString(),
      agentName: 'simulation',
      action: `Executing: ${action.title}`,
      detail: `${action.description} [Assigned: ${action.assignedTo}] [Target: ${action.target}]`,
      status: action.priority === 'immediate' ? 'completed' : 'in_progress',
    });
    minuteOffset += action.priority === 'immediate' ? 2 : 5;
  }

  // Final step
  steps.push({
    timestamp: new Date(now.getTime() + minuteOffset * 60000).toISOString(),
    agentName: 'orchestrator',
    action: 'Pipeline complete',
    detail: 'All actions simulated. Results compiled and metrics calculated.',
    status: 'completed',
  });

  return steps;
}

// ─── Alert Generation (Fallback) ─────────────────────────────────

function generateAlerts(crisis: CrisisEvent): SimulatedAlert[] {
  const now = new Date();
  const alerts: SimulatedAlert[] = [];

  const alertTemplates: Record<string, Array<Omit<SimulatedAlert, 'id' | 'sentAt'>>> = {
    flood: [
      {
        type: 'sms',
        message: `⚠️ FLOOD ALERT: Severe flooding in ${crisis.affectedArea.sectors.join(', ')}. Avoid travel. Stay indoors. Emergency: 1122`,
        messageUrdu: `⚠️ سیلاب الرٹ: ${crisis.affectedArea.sectors.join('، ')} میں شدید سیلاب۔ سفر سے گریز کریں۔ ایمرجنسی: 1122`,
        targetArea: crisis.affectedArea.sectors.join(', '),
        recipientCount: Math.round(crisis.affectedArea.estimatedPopulation * 0.7),
      },
      {
        type: 'siren',
        message: 'Flood warning siren activated in affected sectors',
        messageUrdu: 'متاثرہ سیکٹرز میں سیلابی خطرے کا سائرن چالو',
        targetArea: crisis.affectedArea.sectors.join(', '),
        recipientCount: crisis.affectedArea.estimatedPopulation,
      },
      {
        type: 'broadcast',
        message: `NDMA Emergency Broadcast: Urban flooding in Islamabad/Rawalpindi. ${crisis.affectedArea.sectors.join(', ')} severely affected. All citizens advised to stay indoors. Emergency helpline: 1122.`,
        messageUrdu: `این ڈی ایم اے ایمرجنسی نشریات: اسلام آباد/راولپنڈی میں شہری سیلاب۔ ہنگامی مدد: 1122`,
        targetArea: 'Islamabad/Rawalpindi',
        recipientCount: 500000,
      },
    ],
    heatwave: [
      {
        type: 'sms',
        message: `🌡️ EXTREME HEAT ALERT: Temperature 47°C in Islamabad. Avoid outdoor activity 10AM-5PM. Stay hydrated. Emergency: 1122`,
        messageUrdu: `🌡️ شدید گرمی الرٹ: اسلام آباد میں درجہ حرارت 47 ڈگری۔ باہر نکلنے سے گریز کریں۔ ایمرجنسی: 1122`,
        targetArea: 'Islamabad/Rawalpindi',
        recipientCount: 300000,
      },
      {
        type: 'push',
        message: 'Heat relief camps active at G-10, F-8, Blue Area, I-8, Saddar. Free water & ORS available.',
        messageUrdu: 'ہیٹ ریلیف کیمپ G-10، F-8، بلیو ایریا، I-8، صدر میں فعال۔ مفت پانی اور او آر ایس دستیاب۔',
        targetArea: crisis.affectedArea.sectors.join(', '),
        recipientCount: Math.round(crisis.affectedArea.estimatedPopulation * 0.5),
      },
    ],
    accident: [
      {
        type: 'sms',
        message: `🚨 TRAFFIC ALERT: Major accident at ${crisis.location.name ?? 'Islamabad'}. Road closed. Use alternate routes. Blood donation needed at PIMS.`,
        messageUrdu: `🚨 ٹریفک الرٹ: ${crisis.location.name ?? 'اسلام آباد'} پر بڑا حادثہ۔ سڑک بند۔ متبادل راستے استعمال کریں۔`,
        targetArea: crisis.affectedArea.sectors.join(', '),
        recipientCount: Math.round(crisis.affectedArea.estimatedPopulation * 0.4),
      },
      {
        type: 'push',
        message: `PIMS Blood Bank urgently needs Type B+ and O- donations. Please visit PIMS if you can help.`,
        messageUrdu: `پمز بلڈ بینک کو فوری طور پر B+ اور O- خون کی ضرورت ہے۔`,
        targetArea: 'Islamabad',
        recipientCount: 200000,
      },
    ],
  };

  const templates = alertTemplates[crisis.type] ?? alertTemplates.accident ?? [];

  for (let i = 0; i < templates.length; i++) {
    alerts.push({
      ...templates[i],
      id: `alert-sim-${crisis.id}-${i + 1}`,
      sentAt: new Date(now.getTime() + i * 120000).toISOString(), // 2 min apart
    });
  }

  return alerts;
}

// ─── Main Agent ───────────────────────────────────────────────────

export class SimulationAgent {
  private sessionId: string;
  private traceSteps: AgentTraceStep[] = [];
  private startTime: number = 0;

  constructor(sessionId: string) {
    this.sessionId = sessionId;
  }

  /**
   * Simulate the execution of an action plan for a crisis
   */
  async simulate(
    crisis: CrisisEvent,
    plan: ActionPlan,
  ): Promise<{
    result: SimulationResult;
    trace: AgentTrace;
  }> {
    this.startTime = Date.now();
    this.traceSteps = [];

    const simId = `sim-${plan.id}-${Date.now()}`;

    this.addTraceStep(
      'simulation_start',
      `Simulating plan "${plan.id}" for crisis "${crisis.title}"`,
      `${plan.totalActions} actions to simulate`,
      0,
      undefined,
      `Beginning AI-driven simulation of ${plan.totalActions} response actions for ${crisis.type} crisis.`,
    );

    // Call Gemini to simulate situation-specific metrics, alerts, and timeline
    let geminiSim: any = null;
    const promptStart = Date.now();
    try {
      const prompt = `You are a crisis response simulation engine for Islamabad/Rawalpindi, Pakistan.
Analyze the following crisis and the proposed response action plan:

CRISIS:
- Type: ${crisis.type}
- Title: ${crisis.title}
- Description: ${crisis.description}
- Severity: ${crisis.severity}
- Location: ${crisis.location.name} (Latitude: ${crisis.location.latitude}, Longitude: ${crisis.location.longitude})
- Sectors Affected: ${crisis.affectedArea.sectors.join(', ')}
- Estimated Population: ${crisis.affectedArea.estimatedPopulation}

RESPONSE PLAN:
${JSON.stringify(plan.actions.map(a => ({
  category: a.category,
  title: a.title,
  description: a.description,
  priority: a.priority,
  assignedTo: a.assignedTo,
  target: a.target
})), null, 2)}

Simulate the execution of these actions in real-time. Calculate:
1. Outcome metrics (responseTimeMinutes, populationProtected, roadsCleared, emergencyUnitsDeployed, estimatedDamagePrevented in PKR Crores, casualtiesAverted, overallEffectiveness out of 100).
2. Exactly six before vs after scenarios comparing "No Action" (pre-fed baseline) to "Coordinated CIRO response" using icons matching Ionicons names (e.g. 'time', 'people', 'car', 'medkit', 'cash', 'heart').
3. Simulated alerts (SMS, push, siren, or broadcast) sent to citizens with bilingual English and Urdu messages.
4. An execution timeline (array of steps with 'agentName', 'action', 'detail', 'status' as 'completed' | 'in_progress').
5. An overall score (0-100) and a comprehensive summary paragraph detailing the simulation results and citizen responses.
Use realistic Pakistani locations, Urdu translations, and agency roles. Make it extremely realistic and situation-specific.`;

      geminiSim = await promptWithSchema<any>(prompt, simResultSchema);
      
      this.addTraceStep(
        'gemini_simulation_success',
        `Prompted Gemini for full crisis simulation`,
        `Successfully simulated metrics, alerts, and timeline via Gemini. Score: ${geminiSim.overallScore}%`,
        Date.now() - promptStart,
        2500, // Estimated tokens used
        `Gemini has successfully completed the simulation for the crisis. Computed overall score: ${geminiSim.overallScore}%. Summary: ${geminiSim.summary}`
      );
    } catch (e) {
      this.addTraceStep(
        'gemini_simulation_failed',
        `Error prompting Gemini: ${e instanceof Error ? e.message : String(e)}`,
        'Falling back to rule-based simulation engine',
        Date.now() - promptStart,
        0,
        'Gemini model was unavailable or timed out. Initiating deterministic rules engines for metrics and timeline creation.'
      );
    }

    // Parse metrics
    const metrics: OutcomeMetrics = geminiSim ? {
      responseTimeMinutes: geminiSim.responseTimeMinutes,
      populationProtected: geminiSim.populationProtected,
      roadsCleared: geminiSim.roadsCleared,
      emergencyUnitsDeployed: geminiSim.emergencyUnitsDeployed,
      estimatedDamagePrevented: geminiSim.estimatedDamagePrevented,
      casualtiesAverted: geminiSim.casualtiesAverted,
      overallEffectiveness: geminiSim.overallEffectiveness,
    } : generateMetrics(crisis, plan);

    // Parse before/after
    const beforeAfter: BeforeAfterScenario[] = geminiSim ? geminiSim.beforeAfterScenarios : generateBeforeAfter(crisis, metrics);

    // Parse timeline
    const timeline: SimulationTimelineStep[] = [];
    const now = new Date();
    if (geminiSim && Array.isArray(geminiSim.timeline)) {
      geminiSim.timeline.forEach((step: any, idx: number) => {
        timeline.push({
          timestamp: new Date(now.getTime() + idx * 60000).toISOString(),
          agentName: step.agentName || 'simulation',
          action: step.action || 'Action Executed',
          detail: step.detail || '',
          status: step.status || 'completed',
        });
      });
    } else {
      timeline.push(...generateTimeline(plan));
    }

    // Parse alerts
    const alerts: SimulatedAlert[] = [];
    if (geminiSim && Array.isArray(geminiSim.simulatedAlerts)) {
      geminiSim.simulatedAlerts.forEach((alert: any, idx: number) => {
        alerts.push({
          id: `alert-sim-${crisis.id}-${idx + 1}`,
          type: alert.type || 'sms',
          message: alert.message || '',
          messageUrdu: alert.messageUrdu || '',
          targetArea: alert.targetArea || crisis.location.name || 'Islamabad',
          recipientCount: alert.recipientCount || 0,
          sentAt: new Date(now.getTime() + idx * 120000).toISOString(),
        });
      });
    } else {
      alerts.push(...generateAlerts(crisis));
    }

    // Emergency Tickets
    const ticketStart = Date.now();
    let tickets: EmergencyTicket[] = [];
    try {
      tickets = await createEmergencyDispatch(crisis);
    } catch (error) {
      this.addTraceStep(
        'ticket_error',
        'Error generating emergency tickets',
        `Error: ${error instanceof Error ? error.message : String(error)}`,
        0,
      );
    }

    this.addTraceStep(
      'tickets_generated',
      `Generating emergency dispatch tickets`,
      `${tickets.length} Rescue 1122 tickets created`,
      Date.now() - ticketStart,
      undefined,
      `Generated ${tickets.length} Rescue 1122-style dispatch tickets for localized unit assignments.`
    );

    const overallScore = geminiSim ? geminiSim.overallScore : Math.round(
      metrics.overallEffectiveness * 0.4 +
        (Math.min(plan.totalActions, 10) / 10) * 100 * 0.2 +
        (tickets.length > 0 ? 80 : 40) * 0.2 +
        (alerts.length > 0 ? 90 : 30) * 0.2,
    );

    const completedAt = new Date().toISOString();
    const totalDuration = Date.now() - this.startTime;

    const summary = geminiSim ? geminiSim.summary : `Simulation of ${crisis.type} crisis response completed with ${overallScore}% effectiveness score. ${plan.totalActions} actions executed across ${new Set(plan.actions.map((a) => a.category)).size} categories. ${metrics.emergencyUnitsDeployed} emergency units deployed with ${metrics.responseTimeMinutes}-minute average response time. Estimated ${metrics.estimatedDamagePrevented} in damage prevented and ${metrics.casualtiesAverted} casualties averted. ${tickets.length} emergency tickets generated, ${alerts.length} public alerts sent.`;

    this.addTraceStep(
      'simulation_complete',
      `Simulation finalized`,
      `Score: ${overallScore}%, Duration: ${totalDuration}ms`,
      totalDuration,
      undefined,
      summary,
    );

    const result: SimulationResult = {
      id: simId,
      crisisId: crisis.id,
      actionPlanId: plan.id,
      outcomeMetrics: metrics,
      beforeAfterScenarios: beforeAfter,
      timeline,
      emergencyTickets: tickets,
      simulatedAlerts: alerts,
      overallScore,
      summary,
      startedAt: new Date(this.startTime).toISOString(),
      completedAt,
    };

    const trace = this.buildTrace(crisis, plan, result);
    return { result, trace };
  }

  // ─── Internal Helpers ─────────────────────────────────────────

  private addTraceStep(
    action: string,
    input: string,
    output: string,
    durationMs: number,
    tokensUsed?: number,
    reasoning?: string,
  ) {
    this.traceSteps.push({
      timestamp: new Date().toISOString(),
      action,
      input,
      output,
      durationMs,
      tokensUsed,
      reasoning,
    });
  }

  private buildTrace(crisis: CrisisEvent, plan: ActionPlan, result: SimulationResult): AgentTrace {
    const now = new Date().toISOString();
    return {
      id: `trace-simulation-${this.sessionId}-${Date.now()}`,
      agentName: 'simulation',
      sessionId: this.sessionId,
      startedAt: new Date(this.startTime).toISOString(),
      completedAt: now,
      status: 'success',
      steps: this.traceSteps,
      totalDurationMs: Date.now() - this.startTime,
      totalTokensUsed: this.traceSteps.reduce((sum, s) => sum + (s.tokensUsed ?? 0), 0),
      inputSummary: `ActionPlan "${plan.id}" with ${plan.totalActions} actions for crisis "${crisis.title}"`,
      outputSummary: `SimulationResult: Score ${result.overallScore}%, ${result.emergencyTickets.length} tickets, ${result.simulatedAlerts.length} alerts`,
    };
  }
}
