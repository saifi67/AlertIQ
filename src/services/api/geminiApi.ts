/**
 * AlertIQ CIRO — Gemini AI API Wrapper
 * Uses @google/genai package for structured output, function calling, and crisis analysis.
 */

import { GoogleGenAI, Type } from '@google/genai';
import { GEMINI_API_KEY, GEMINI_MODEL } from './config';
import type { ProcessedSignal, CrisisEvent, Action, SeverityLevel } from '@/services/agents/types';

// ─── Initialize Gemini ────────────────────────────────────────────
const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

// ─── Function Calling Tool Definitions ────────────────────────────
const crisisToolDefinitions = [
  {
    name: 'analyzeWeatherConditions',
    description: 'Analyze current weather data for crisis assessment in Islamabad/Rawalpindi region',
    parameters: {
      type: Type.OBJECT,
      properties: {
        location: {
          type: Type.STRING,
          description: 'Location sector name, e.g. G-10, F-8, Blue Area',
        },
        crisisType: {
          type: Type.STRING,
          description: 'Type of crisis being assessed: flood, heatwave, storm, etc.',
        },
      },
      required: ['location', 'crisisType'],
    },
  },
  {
    name: 'assessTrafficImpact',
    description: 'Assess traffic conditions and suggest rerouting for affected areas',
    parameters: {
      type: Type.OBJECT,
      properties: {
        affectedSectors: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'List of affected sectors in Islamabad/Rawalpindi',
        },
        severity: {
          type: Type.STRING,
          description: 'Crisis severity level: info, low, medium, high, critical, extreme',
        },
      },
      required: ['affectedSectors', 'severity'],
    },
  },
  {
    name: 'recommendCrisisResponse',
    description: 'Generate crisis response recommendations based on situation analysis',
    parameters: {
      type: Type.OBJECT,
      properties: {
        crisisType: {
          type: Type.STRING,
          description: 'Type of crisis: flood, heatwave, earthquake, fire, accident, etc.',
        },
        severity: {
          type: Type.STRING,
          description: 'Severity level of the crisis',
        },
        location: {
          type: Type.STRING,
          description: 'Primary location of the crisis',
        },
        populationAffected: {
          type: Type.NUMBER,
          description: 'Estimated number of people affected',
        },
      },
      required: ['crisisType', 'severity', 'location'],
    },
  },
];

// ═══════════════════════════════════════════════════════════════════
// STRUCTURED OUTPUT FUNCTIONS
// ═══════════════════════════════════════════════════════════════════

/**
 * Classify a raw signal — extract crisis type, severity, location, language, sentiment
 */
export async function classifySignal(rawContent: string): Promise<{
  crisisType: string;
  severity: string;
  confidence: number;
  location: string | null;
  sector: string | null;
  sentiment: string;
  language: string;
  keywords: string[];
  normalizedContent: string;
  isRelevant: boolean;
}> {
  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: `You are a crisis signal classifier for Islamabad/Rawalpindi, Pakistan.
Analyze this signal and classify it:

"${rawContent}"

Classify the crisis type, severity (info/low/medium/high/critical/extreme), confidence (0-1), extract location (sector name like G-10, F-8, Blue Area, Saddar, or null), sentiment (negative/neutral/positive/urgent), detect language (en/ur/roman_urdu/mixed), extract keywords, normalize the content to English if needed, and determine if it's relevant to crisis monitoring.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          crisisType: { type: Type.STRING },
          severity: { type: Type.STRING },
          confidence: { type: Type.NUMBER },
          location: { type: Type.STRING, nullable: true },
          sector: { type: Type.STRING, nullable: true },
          sentiment: { type: Type.STRING },
          language: { type: Type.STRING },
          keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          normalizedContent: { type: Type.STRING },
          isRelevant: { type: Type.BOOLEAN },
        },
        required: [
          'crisisType', 'severity', 'confidence', 'sentiment',
          'language', 'keywords', 'normalizedContent', 'isRelevant',
        ],
      },
    },
  });

  const text = response.text ?? '{}';
  return JSON.parse(text);
}

/**
 * Analyze multiple crisis signals and determine if a crisis is emerging
 */
export async function analyzeCrisisSignals(signals: ProcessedSignal[]): Promise<{
  isCrisis: boolean;
  crisisType: string;
  title: string;
  description: string;
  severity: string;
  confidence: number;
  affectedSectors: string[];
  estimatedPopulation: number;
  radiusKm: number;
  explanation: string;
  tags: string[];
}> {
  const signalSummary = signals.map((s) => ({
    source: s.source,
    content: s.normalizedContent,
    crisisType: s.crisisType,
    severity: s.severity,
    location: s.location?.name ?? 'unknown',
    confidence: s.confidence,
    timestamp: s.timestamp,
  }));

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: `You are a crisis detection AI for Islamabad/Rawalpindi, Pakistan. Analyze these processed signals and determine if a crisis event is emerging.

SIGNALS:
${JSON.stringify(signalSummary, null, 2)}

Determine:
1. Whether these signals indicate a real crisis
2. The type and severity of the crisis
3. Affected areas and estimated impact
4. Provide a clear explanation of your reasoning`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isCrisis: { type: Type.BOOLEAN },
          crisisType: { type: Type.STRING },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          severity: { type: Type.STRING },
          confidence: { type: Type.NUMBER },
          affectedSectors: { type: Type.ARRAY, items: { type: Type.STRING } },
          estimatedPopulation: { type: Type.NUMBER },
          radiusKm: { type: Type.NUMBER },
          explanation: { type: Type.STRING },
          tags: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'isCrisis', 'crisisType', 'title', 'description',
          'severity', 'confidence', 'affectedSectors',
          'estimatedPopulation', 'radiusKm', 'explanation', 'tags',
        ],
      },
    },
  });

  const text = response.text ?? '{}';
  return JSON.parse(text);
}

/**
 * Generate crisis response action plan
 */
export async function generateCrisisResponse(crisis: CrisisEvent): Promise<{
  actions: Array<{
    category: string;
    title: string;
    description: string;
    priority: string;
    target: string;
    estimatedImpact: string;
    estimatedDuration: string;
    assignedTo: string;
    resources: string[];
  }>;
  overallPriority: string;
  estimatedCompletionTime: string;
  reasoning: string;
}> {
  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: `You are a crisis response planner for Islamabad/Rawalpindi, Pakistan. Generate an actionable response plan for this crisis:

CRISIS:
- Type: ${crisis.type}
- Title: ${crisis.title}
- Description: ${crisis.description}
- Severity: ${crisis.severity}
- Location: ${crisis.location.name ?? 'Islamabad'}
- Affected Sectors: ${crisis.affectedArea.sectors.join(', ')}
- Estimated Population: ${crisis.affectedArea.estimatedPopulation}

Generate specific, actionable items including:
- Traffic rerouting (specific Islamabad roads and alternatives)
- Emergency dispatch (Rescue 1122, Police, Fire Brigade)
- Public alerts (SMS, broadcasts)
- Resource allocation (hospitals: PIMS, Polyclinic, etc.)
- Evacuation if needed

Use real Islamabad locations and agency names.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          actions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                priority: { type: Type.STRING },
                target: { type: Type.STRING },
                estimatedImpact: { type: Type.STRING },
                estimatedDuration: { type: Type.STRING },
                assignedTo: { type: Type.STRING },
                resources: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                'category', 'title', 'description', 'priority',
                'target', 'estimatedImpact', 'estimatedDuration',
                'assignedTo', 'resources',
              ],
            },
          },
          overallPriority: { type: Type.STRING },
          estimatedCompletionTime: { type: Type.STRING },
          reasoning: { type: Type.STRING },
        },
        required: ['actions', 'overallPriority', 'estimatedCompletionTime', 'reasoning'],
      },
    },
  });

  const text = response.text ?? '{}';
  return JSON.parse(text);
}

/**
 * Generate realistic mock data for a given scenario
 */
export async function generateMockData(
  scenario: string,
  dataType: 'social_posts' | 'weather' | 'traffic' | 'news' | 'emergency',
  count: number = 5,
): Promise<unknown> {
  const prompts: Record<string, string> = {
    social_posts: `Generate ${count} realistic social media posts about a ${scenario} crisis in Islamabad/Rawalpindi, Pakistan. 
Mix English and Roman Urdu (like "G-10 mein pani bhar gaya hai"). 
Include realistic usernames, timestamps, engagement metrics, and hashtags.
Posts should be from Twitter, Reddit, and local news platforms.
Make them feel authentic — some concerned, some panicked, some informational.`,

    weather: `Generate realistic weather data for Islamabad during a ${scenario} event.
Include current conditions, alerts, and 6-hour forecast.
Use realistic values for the region (temp in Celsius, wind in km/h).`,

    traffic: `Generate realistic traffic data for Islamabad during a ${scenario} crisis.
Include ${count} traffic incidents on real Islamabad roads (IJP Road, Margalla Road, 7th Avenue, etc.).
Include congestion levels, affected routes, and detour suggestions.`,

    news: `Generate ${count} realistic news headlines and summaries about a ${scenario} crisis in Islamabad/Rawalpindi.
Use Pakistani news agency style (Dawn, Geo, ARY).`,

    emergency: `Generate ${count} realistic Rescue 1122 style emergency dispatch tickets for a ${scenario} crisis in Islamabad.
Include call details, unit assignments, response times, and status updates.`,
  };

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: prompts[dataType] ?? prompts.social_posts,
    config: {
      responseMimeType: 'application/json',
    },
  });

  const text = response.text ?? '[]';
  return JSON.parse(text);
}

/**
 * Generic structured prompt for any agent
 */
export async function promptWithSchema<T>(
  prompt: string,
  schema: Record<string, unknown>,
): Promise<T> {
  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: schema as any,
    },
  });

  const text = response.text ?? '{}';
  return JSON.parse(text) as T;
}

/**
 * Simple text generation (no structured output)
 */
export async function generateText(prompt: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
  });

  return response.text ?? '';
}

export { ai, crisisToolDefinitions };
