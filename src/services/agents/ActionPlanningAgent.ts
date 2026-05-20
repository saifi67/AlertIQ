/**
 * AlertIQ CIRO — Action Planning Agent
 * Takes a CrisisEvent and generates a prioritized ActionPlan
 * with specific actions: traffic rerouting, dispatch, alerts, resource allocation.
 */

import { generateCrisisResponse } from '@/services/api/geminiApi';
import type {
  CrisisEvent,
  ActionPlan,
  Action,
  ActionCategory,
  ActionPriority,
  AgentTrace,
  AgentTraceStep,
} from './types';

// ─── Fallback Action Templates ────────────────────────────────────

const ACTION_TEMPLATES: Record<string, Array<Omit<Action, 'id'>>> = {
  flood: [
    {
      category: 'emergency_dispatch',
      title: 'Deploy Rescue 1122 Teams',
      description: 'Dispatch rescue teams with boats and pumps to flooded areas. Priority: G-10 Markaz, I-8 Underpass, Nullah Leh banks.',
      priority: 'immediate',
      status: 'pending',
      target: 'G-10 Markaz, I-8 Underpass',
      estimatedImpact: 'Rescue of 50+ stranded families',
      estimatedDuration: '2-4 hours',
      assignedTo: 'Rescue 1122 ICT',
      dependencies: [],
      resources: ['Rescue boats (3)', 'Water pumps (5)', 'Life jackets (50)', 'Rescue teams (4)'],
    },
    {
      category: 'traffic_rerouting',
      title: 'Close and Divert Flooded Roads',
      description: 'Close G-10 Markaz main road, IJP Road (Pirwadhai-Faizabad section), and I-8 underpass. Deploy traffic police at diversion points.',
      priority: 'immediate',
      status: 'pending',
      target: 'G-10, IJP Road, I-8 Underpass',
      estimatedImpact: 'Prevent vehicles from entering flooded zones, reduce accidents',
      estimatedDuration: '6-12 hours',
      assignedTo: 'Traffic Police ICT & Rawalpindi',
      dependencies: [],
      resources: ['Traffic barriers (20)', 'Traffic wardens (12)', 'Diversion signs (15)'],
    },
    {
      category: 'public_alert',
      title: 'Issue Emergency Alert via SMS & Broadcasts',
      description: 'Send emergency SMS to all residents in affected sectors. Broadcast warning on local radio/TV. Alert message in Urdu and English.',
      priority: 'immediate',
      status: 'pending',
      target: 'Islamabad & Rawalpindi residents',
      estimatedImpact: 'Warn 200,000+ residents to avoid flooded areas',
      estimatedDuration: '30 minutes',
      assignedTo: 'NDMA Communication Cell',
      dependencies: [],
      resources: ['SMS gateway', 'PTV broadcast slot', 'Radio Pakistan alert'],
    },
    {
      category: 'resource_allocation',
      title: 'Activate Hospital Emergency Protocols',
      description: 'Alert PIMS, Polyclinic, and Holy Family Hospital ERs. Pre-position additional medical supplies. Ensure ambulance routes are clear.',
      priority: 'high',
      status: 'pending',
      target: 'PIMS, Polyclinic, Holy Family Hospital',
      estimatedImpact: 'Reduce medical response time for flood injuries',
      estimatedDuration: '1 hour',
      assignedTo: 'Ministry of Health ICT',
      dependencies: [],
      resources: ['Additional ER staff (15)', 'Trauma kits (20)', 'Anti-venom supplies'],
    },
    {
      category: 'shelter_activation',
      title: 'Open Relief Camps',
      description: 'Activate relief camps at Government schools in G-9 and I-10. Provide food, clean water, and blankets for displaced families.',
      priority: 'high',
      status: 'pending',
      target: 'G-9 Government School, I-10 Community Center',
      estimatedImpact: 'Shelter for 500+ displaced persons',
      estimatedDuration: '12-24 hours',
      assignedTo: 'NDMA & District Administration',
      dependencies: [],
      resources: ['Tents (20)', 'Food packets (500)', 'Water tankers (3)', 'Blankets (300)'],
    },
    {
      category: 'infrastructure_repair',
      title: 'Deploy Water Pumping Operations',
      description: 'Install heavy-duty pumps at G-10 Markaz, I-8 underpass, and key drainage choke points. Clear blocked drains.',
      priority: 'medium',
      status: 'pending',
      target: 'G-10, I-8, Nullah Leh drainage',
      estimatedImpact: 'Drain standing water from roads in 4-6 hours',
      estimatedDuration: '4-8 hours',
      assignedTo: 'CDA / WASA Rawalpindi',
      dependencies: [],
      resources: ['Industrial pumps (8)', 'Drainage crews (5)', 'Heavy machinery (2)'],
    },
  ],
  heatwave: [
    {
      category: 'public_alert',
      title: 'Issue Extreme Heat Warning',
      description: 'Broadcast heat advisory on all media. SMS warning to residents. Urge avoidance of outdoor activity 10 AM - 5 PM.',
      priority: 'immediate',
      status: 'pending',
      target: 'All Islamabad/Rawalpindi residents',
      estimatedImpact: 'Reduce heatstroke cases by 40%',
      estimatedDuration: '30 minutes',
      assignedTo: 'PDMA Punjab & NDMA',
      dependencies: [],
      resources: ['SMS gateway', 'Media broadcast coordination'],
    },
    {
      category: 'resource_allocation',
      title: 'Set Up Heat Relief Stations',
      description: 'Deploy 15 heat relief stations across Islamabad with free water, ORS, and shade. Priority areas: Blue Area, G-10, F-8, Saddar.',
      priority: 'high',
      status: 'pending',
      target: 'Blue Area, G-10, F-8, Saddar, I-8',
      estimatedImpact: 'Provide immediate relief to outdoor workers and commuters',
      estimatedDuration: '2 hours setup',
      assignedTo: 'CDA & Islamabad Administration',
      dependencies: [],
      resources: ['Water coolers (15)', 'ORS packets (5000)', 'Shade tents (15)', 'Volunteers (30)'],
    },
    {
      category: 'medical_response',
      title: 'Pre-Position Ambulances',
      description: 'Deploy additional ambulances near construction sites, markets, and outdoor labour areas. PIMS and Polyclinic on heatstroke alert.',
      priority: 'high',
      status: 'pending',
      target: 'Blue Area construction, G-10, Saddar',
      estimatedImpact: 'Reduce heatstroke response time to under 8 minutes',
      estimatedDuration: '1 hour',
      assignedTo: 'Rescue 1122',
      dependencies: [],
      resources: ['Ambulances (5)', 'Paramedics (10)', 'IV fluid kits (100)'],
    },
    {
      category: 'communication',
      title: 'Coordinate with IESCO on Loadshedding',
      description: 'Request IESCO to minimize loadshedding during peak heat hours. Priority restoration for hospitals and relief camps.',
      priority: 'high',
      status: 'pending',
      target: 'IESCO regional office',
      estimatedImpact: 'Maintain cooling for vulnerable populations',
      estimatedDuration: 'Ongoing',
      assignedTo: 'DC Islamabad Office',
      dependencies: [],
      resources: ['Coordination with IESCO control room'],
    },
  ],
  accident: [
    {
      category: 'emergency_dispatch',
      title: 'Dispatch Rescue & Medical Teams',
      description: 'Send Rescue 1122, ambulances, and traffic police to Faizabad Interchange. Deploy Jaws of Life if needed.',
      priority: 'immediate',
      status: 'pending',
      target: 'Faizabad Interchange',
      estimatedImpact: 'Immediate medical attention for 8+ injured',
      estimatedDuration: '30 minutes response',
      assignedTo: 'Rescue 1122 & ICT Police',
      dependencies: [],
      resources: ['Ambulances (3)', 'Rescue teams (2)', 'Jaws of Life (1)', 'Police patrol (2)'],
    },
    {
      category: 'traffic_rerouting',
      title: 'Divert Traffic from Faizabad',
      description: 'Close Faizabad Interchange to regular traffic. Divert to IJP Road and 9th Avenue. Deploy traffic wardens at key intersections.',
      priority: 'immediate',
      status: 'pending',
      target: 'Faizabad Interchange & surrounding roads',
      estimatedImpact: 'Clear emergency access, prevent secondary accidents',
      estimatedDuration: '3-5 hours',
      assignedTo: 'Traffic Police ICT',
      dependencies: [],
      resources: ['Traffic barriers (10)', 'Traffic wardens (8)', 'Tow trucks (2)'],
    },
    {
      category: 'resource_allocation',
      title: 'Alert PIMS Trauma Center',
      description: 'Notify PIMS and Polyclinic trauma centers. Request blood bank preparation (Type B+ and O-). Prepare for critical patients.',
      priority: 'immediate',
      status: 'pending',
      target: 'PIMS Hospital, Polyclinic',
      estimatedImpact: 'Zero delay in trauma treatment for critical patients',
      estimatedDuration: '15 minutes',
      assignedTo: 'PIMS Administration',
      dependencies: [],
      resources: ['Trauma surgeons on call', 'Blood units (B+, O-)', 'OR preparation'],
    },
    {
      category: 'public_alert',
      title: 'Issue Traffic Advisory',
      description: 'Broadcast traffic advisory on radio and social media. Advise commuters to avoid Faizabad area. Provide alternate routes.',
      priority: 'high',
      status: 'pending',
      target: 'Islamabad commuters',
      estimatedImpact: 'Prevent traffic buildup, ensure emergency access',
      estimatedDuration: '20 minutes',
      assignedTo: 'ICT Administration',
      dependencies: [],
      resources: ['Social media channels', 'Radio broadcast'],
    },
  ],
};

// ─── Main Agent ───────────────────────────────────────────────────

export class ActionPlanningAgent {
  private sessionId: string;
  private traceSteps: AgentTraceStep[] = [];
  private startTime: number = 0;

  constructor(sessionId: string) {
    this.sessionId = sessionId;
  }

  /**
   * Generate an action plan for a crisis event
   */
  async generateActionPlan(crisis: CrisisEvent): Promise<{
    plan: ActionPlan;
    trace: AgentTrace;
  }> {
    this.startTime = Date.now();
    this.traceSteps = [];

    const planId = `plan-${crisis.id}-${Date.now()}`;

    this.addTraceStep(
      'planning_start',
      `Crisis: "${crisis.title}" (${crisis.type}, ${crisis.severity})`,
      '',
      0,
      undefined,
      `Initiating action planning for ${crisis.type} crisis in ${crisis.affectedArea.sectors.join(', ')}. Severity: ${crisis.severity}. Estimated ${crisis.affectedArea.estimatedPopulation.toLocaleString()} people affected.`,
    );

    let actions: Action[];
    let overallPriority: ActionPriority;
    let estimatedCompletion: string;
    let reasoning: string;

    try {
      // Try Gemini for intelligent planning
      const geminiStart = Date.now();
      const geminiPlan = await generateCrisisResponse(crisis);

      this.addTraceStep(
        'gemini_planning',
        `Crisis context sent to Gemini`,
        `Generated ${geminiPlan.actions.length} actions. Priority: ${geminiPlan.overallPriority}`,
        Date.now() - geminiStart,
        undefined,
        geminiPlan.reasoning,
      );

      actions = geminiPlan.actions.map((a, idx) => ({
        id: `action-${planId}-${idx + 1}`,
        category: validateCategory(a.category),
        title: a.title,
        description: a.description,
        priority: validatePriority(a.priority),
        status: 'pending' as const,
        target: a.target,
        estimatedImpact: a.estimatedImpact,
        estimatedDuration: a.estimatedDuration,
        assignedTo: a.assignedTo,
        dependencies: [],
        resources: a.resources ?? [],
      }));

      overallPriority = validatePriority(geminiPlan.overallPriority);
      estimatedCompletion = geminiPlan.estimatedCompletionTime;
      reasoning = geminiPlan.reasoning;
    } catch (error) {
      // Fallback to template-based planning
      this.addTraceStep(
        'fallback_planning',
        `Gemini unavailable. Using template for ${crisis.type}`,
        '',
        0,
        undefined,
        'Falling back to pre-defined action templates for this crisis type.',
      );

      const templates = ACTION_TEMPLATES[crisis.type] ?? ACTION_TEMPLATES.accident ?? [];
      actions = templates.map((t, idx) => ({
        ...t,
        id: `action-${planId}-${idx + 1}`,
      }));

      overallPriority = crisis.severity === 'critical' || crisis.severity === 'extreme' ? 'immediate' : 'high';
      estimatedCompletion = crisis.severity === 'critical' ? '4-6 hours' : '6-12 hours';
      reasoning = `Generated ${actions.length} actions from predefined templates for ${crisis.type} crisis. Actions prioritized based on severity level (${crisis.severity}).`;
    }

    // Sort actions by priority
    const priorityOrder: ActionPriority[] = ['immediate', 'high', 'medium', 'low'];
    actions.sort((a, b) => priorityOrder.indexOf(a.priority) - priorityOrder.indexOf(b.priority));

    this.addTraceStep(
      'actions_prioritized',
      `${actions.length} actions generated`,
      `Immediate: ${actions.filter((a) => a.priority === 'immediate').length}, High: ${actions.filter((a) => a.priority === 'high').length}, Medium: ${actions.filter((a) => a.priority === 'medium').length}`,
      0,
      undefined,
      `Actions sorted by priority. ${actions.filter((a) => a.priority === 'immediate').length} immediate actions require deployment within minutes.`,
    );

    const plan: ActionPlan = {
      id: planId,
      crisisId: crisis.id,
      actions,
      totalActions: actions.length,
      estimatedCompletionTime: estimatedCompletion,
      reasoning,
      createdAt: new Date().toISOString(),
      overallPriority,
    };

    const totalDuration = Date.now() - this.startTime;

    this.addTraceStep(
      'planning_complete',
      `Action plan ${plan.id} finalized`,
      `${plan.totalActions} actions, estimated completion: ${plan.estimatedCompletionTime}`,
      totalDuration,
      undefined,
      `Action plan complete. ${plan.totalActions} response actions generated covering ${new Set(actions.map((a) => a.category)).size} categories. Resources allocated across ${new Set(actions.map((a) => a.assignedTo)).size} agencies.`,
    );

    const trace = this.buildTrace(crisis, plan);
    return { plan, trace };
  }

  // ─── Validators ─────────────────────────────────────────────────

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

  private buildTrace(crisis: CrisisEvent, plan: ActionPlan): AgentTrace {
    const now = new Date().toISOString();
    return {
      id: `trace-planning-${this.sessionId}-${Date.now()}`,
      agentName: 'action_planning',
      sessionId: this.sessionId,
      startedAt: new Date(this.startTime).toISOString(),
      completedAt: now,
      status: 'success',
      steps: this.traceSteps,
      totalDurationMs: Date.now() - this.startTime,
      totalTokensUsed: this.traceSteps.reduce((sum, s) => sum + (s.tokensUsed ?? 0), 0),
      inputSummary: `Crisis: ${crisis.title} (${crisis.type}, ${crisis.severity})`,
      outputSummary: `ActionPlan with ${plan.totalActions} actions, priority: ${plan.overallPriority}`,
    };
  }
}

// ─── Validation Helpers ───────────────────────────────────────────

function validateCategory(cat: string): ActionCategory {
  const valid: ActionCategory[] = [
    'traffic_rerouting', 'emergency_dispatch', 'public_alert',
    'resource_allocation', 'evacuation', 'shelter_activation',
    'medical_response', 'infrastructure_repair', 'communication',
  ];
  return valid.includes(cat as ActionCategory) ? (cat as ActionCategory) : 'resource_allocation';
}

function validatePriority(pri: string): ActionPriority {
  const valid: ActionPriority[] = ['immediate', 'high', 'medium', 'low'];
  return valid.includes(pri as ActionPriority) ? (pri as ActionPriority) : 'high';
}
