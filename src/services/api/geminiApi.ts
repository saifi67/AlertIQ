/**
 * AlertIQ CIRO — Gemini AI API Wrapper
 * Uses @google/genai package for structured output, function calling, and crisis analysis.
 */

import type { CrisisEvent, ProcessedSignal } from "@/services/agents/types";
import { GoogleGenAI, Type } from "@google/genai";
import { GEMINI_API_KEY, GEMINI_MODEL } from "./config";

// ─── Initialize Gemini ────────────────────────────────────────────
let ai: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!GEMINI_API_KEY) {
    throw new Error(
      "Gemini API key is not configured. Set EXPO_PUBLIC_GEMINI_API_KEY and restart Metro.",
    );
  }

  if (!ai) {
    ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
  }

  return ai;
}

// ─── Function Calling Tool Definitions ────────────────────────────
const crisisToolDefinitions = [
  {
    name: "analyzeWeatherConditions",
    description:
      "Analyze current weather data for crisis assessment in Islamabad/Rawalpindi region",
    parameters: {
      type: Type.OBJECT,
      properties: {
        location: {
          type: Type.STRING,
          description: "Location sector name, e.g. G-10, F-8, Blue Area",
        },
        crisisType: {
          type: Type.STRING,
          description:
            "Type of crisis being assessed: flood, heatwave, storm, etc.",
        },
      },
      required: ["location", "crisisType"],
    },
  },
  {
    name: "assessTrafficImpact",
    description:
      "Assess traffic conditions and suggest rerouting for affected areas",
    parameters: {
      type: Type.OBJECT,
      properties: {
        affectedSectors: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "List of affected sectors in Islamabad/Rawalpindi",
        },
        severity: {
          type: Type.STRING,
          description:
            "Crisis severity level: info, low, medium, high, critical, extreme",
        },
      },
      required: ["affectedSectors", "severity"],
    },
  },
  {
    name: "recommendCrisisResponse",
    description:
      "Generate crisis response recommendations based on situation analysis",
    parameters: {
      type: Type.OBJECT,
      properties: {
        crisisType: {
          type: Type.STRING,
          description:
            "Type of crisis: flood, heatwave, earthquake, fire, accident, etc.",
        },
        severity: {
          type: Type.STRING,
          description: "Severity level of the crisis",
        },
        location: {
          type: Type.STRING,
          description: "Primary location of the crisis",
        },
        populationAffected: {
          type: Type.NUMBER,
          description: "Estimated number of people affected",
        },
      },
      required: ["crisisType", "severity", "location"],
    },
  },
];

// ═══════════════════════════════════════════════════════════════════
// STRUCTURED OUTPUT FUNCTIONS
// ═══════════════════════════════════════════════════════════════════

/**
 * Classify a raw signal — extract crisis type, severity, location, language, sentiment
 */
export async function classifySignal(
  rawContent: string,
  base64Image?: string,
): Promise<{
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
  console.log(`[GeminiAPI] 🧠 Calling classifySignal for content...`);
  const contentsArray: any[] = [
    `You are a crisis signal classifier for Pakistan.
Analyze this signal and classify it:

"${rawContent}"

**SIMULATED TOOL EXECUTION REQUIRED**:
1. Use the simulated "Geocoding API" to extract the exact latitude and longitude based on text (e.g., G-10, F-8, Saddar, DHA).
2. Use the simulated "Places API" if a landmark is mentioned to anchor the location.

If an image is attached, analyze the image to confirm the crisis type (e.g., detect fire, flood, accident) and adjust your severity and confidence accordingly.

Classify the crisis type, severity (info/low/medium/high/critical/extreme), confidence (0-1), extract location (sector name or area name, or null), sentiment (negative/neutral/positive/urgent), detect language (en/ur/roman_urdu/mixed), extract keywords, normalize the content to English if needed, and determine if it's relevant to crisis monitoring.`,
    `3. If a campus, university, landmark, interchange, road, or market is mentioned, return that exact place name instead of only the city.`,
  ];

  if (base64Image) {
    contentsArray.push({
      inlineData: {
        data: base64Image,
        mimeType: "image/jpeg", // or png, works generally for jpeg/png
      },
    });
  }

  try {
    const response = await getGeminiClient().models.generateContent({
      model: GEMINI_MODEL,
      contents: contentsArray,
      config: {
        responseMimeType: "application/json",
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
            "crisisType",
            "severity",
            "confidence",
            "sentiment",
            "language",
            "keywords",
            "normalizedContent",
            "isRelevant",
          ],
        },
      },
    });

    const text = response.text ?? "{}";
    return JSON.parse(text);
  } catch (err: any) {
    console.warn(
      "[GeminiAPI] classifySignal failed, attempting GROQ fallback:",
      err?.message || err,
    );
    try {
      const groq = await import("./groqApi");
      return await groq.classifySignal(rawContent, base64Image);
    } catch (gErr: any) {
      console.error("[GeminiAPI] GROQ fallback failed:", gErr?.message || gErr);
      // Final safe fallback — return a conservative, low-confidence result
      return {
        crisisType: "unknown",
        severity: "info",
        confidence: 0.1,
        location: null,
        sector: null,
        sentiment: "neutral",
        language: "en",
        keywords: [],
        normalizedContent: rawContent,
        isRelevant: false,
      };
    }
  }
}

/**
 * Analyze multiple crisis signals and determine if a crisis is emerging
 */
export async function analyzeCrisisSignals(
  signals: ProcessedSignal[],
): Promise<{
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
    location: s.location?.name ?? "unknown",
    confidence: s.confidence,
    timestamp: s.timestamp,
  }));

  console.log(
    `[GeminiAPI] 🧠 Calling analyzeCrisisSignals for ${signals.length} signals...`,
  );
  const response = await getGeminiClient().models.generateContent({
    model: GEMINI_MODEL,
    contents: `You are a crisis detection AI for Islamabad/Rawalpindi, Pakistan. Analyze these processed signals and determine if a crisis event is emerging.

SIGNALS:
${JSON.stringify(signalSummary, null, 2)}

**SIMULATED TOOL EXECUTION REQUIRED**:
1. Call the simulated "Routes API" to check current traffic conditions and identify any "traffic congestion spikes" in the affected area (The "Before" metric).

Determine:
1. Whether these signals indicate a real crisis
2. The type and severity of the crisis
3. Affected areas and estimated impact
4. Provide a clear explanation of your reasoning (mentioning the traffic spike from the simulated Routes API if applicable)`,
    config: {
      responseMimeType: "application/json",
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
          "isCrisis",
          "crisisType",
          "title",
          "description",
          "severity",
          "confidence",
          "affectedSectors",
          "estimatedPopulation",
          "radiusKm",
          "explanation",
          "tags",
        ],
      },
    },
  });

  const text = response.text ?? "{}";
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
  console.log(
    `[GeminiAPI] 🧠 Calling generateCrisisResponse for crisis: ${crisis.title}...`,
  );
  const response = await getGeminiClient().models.generateContent({
    model: GEMINI_MODEL,
    contents: `You are a crisis response planner for Islamabad/Rawalpindi, Pakistan. Generate an actionable response plan for this crisis:

CRISIS:
- Type: ${crisis.type}
- Title: ${crisis.title}
- Description: ${crisis.description}
- Severity: ${crisis.severity}
- Location: ${crisis.location.name ?? "Islamabad"}
- Affected Sectors: ${crisis.affectedArea.sectors.join(", ")}
- Estimated Population: ${crisis.affectedArea.estimatedPopulation}

Generate specific, actionable items including:
- Traffic rerouting (specific Islamabad roads and alternatives)
- Emergency dispatch (Rescue 1122, Police, Fire Brigade)
- Public alerts (SMS, broadcasts)
- Resource allocation (hospitals: PIMS, Polyclinic, etc.)
- Evacuation if needed

Use real Islamabad locations and agency names.`,
    config: {
      responseMimeType: "application/json",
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
                "category",
                "title",
                "description",
                "priority",
                "target",
                "estimatedImpact",
                "estimatedDuration",
                "assignedTo",
                "resources",
              ],
            },
          },
          overallPriority: { type: Type.STRING },
          estimatedCompletionTime: { type: Type.STRING },
          reasoning: { type: Type.STRING },
        },
        required: [
          "actions",
          "overallPriority",
          "estimatedCompletionTime",
          "reasoning",
        ],
      },
    },
  });

  const text = response.text ?? "{}";
  return JSON.parse(text);
}

/**
 * Generate realistic mock data for a given scenario
 */
export async function generateMockData(
  scenario: string,
  dataType: "social_posts" | "weather" | "traffic" | "news" | "emergency",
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

  const response = await getGeminiClient().models.generateContent({
    model: GEMINI_MODEL,
    contents: prompts[dataType] ?? prompts.social_posts,
    config: {
      responseMimeType: "application/json",
    },
  });

  const text = response.text ?? "[]";
  return JSON.parse(text);
}

/**
 * Generic structured prompt for any agent
 */
export async function promptWithSchema<T>(
  prompt: string,
  schema: Record<string, unknown>,
): Promise<T> {
  const response = await getGeminiClient().models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: schema as any,
    },
  });

  const text = response.text ?? "{}";
  return JSON.parse(text) as T;
}

/**
 * Simple text generation (no structured output)
 */
export async function generateText(prompt: string): Promise<string> {
  const response = await getGeminiClient().models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
  });

  return response.text ?? "";
}

export async function corroborateReport(
  reportContext: {
    description: string;
    category: string;
    location: string;
    evidence?: string[];
    nearbyReports?: number;
    nearbySignals?: number;
  },
  weatherData: any,
  trafficData: any,
  signalsData: any[],
): Promise<{
  verdict: "corroborated" | "partial" | "unverified";
  confidence: number;
  reasoning: string;
}> {
  console.log(
    `[GeminiAPI] 🧠 Calling corroborateReport for: ${reportContext.category} at ${reportContext.location}...`,
  );

  try {
    const response = await getGeminiClient().models.generateContent({
      model: GEMINI_MODEL,
      contents: `You are a strict, objective crisis verification AI for Islamabad/Rawalpindi.
A user has submitted an emergency report. You must decide whether real-world data corroborates their claim.

USER REPORT:
- Category: ${reportContext.category}
- Location: ${reportContext.location}
- Description: "${reportContext.description}"
- Evidence: ${JSON.stringify(reportContext.evidence ?? [])}
- Nearby reports: ${reportContext.nearbyReports ?? 0}
- Nearby signals: ${reportContext.nearbySignals ?? 0}

REAL-WORLD DATA:
- Weather: ${JSON.stringify(weatherData)}
- Traffic Route Delay: ${trafficData ? trafficData.delayMins + " minutes over standard" : "No data"}
- Nearby Signals: ${signalsData.length > 0 ? JSON.stringify(signalsData) : "No nearby signals"}

DECISION LOGIC:
- If a Flood is reported, is it raining heavily? (If yes, corroborate. If dry, unverified).
- If an Accident is reported, is there a severe traffic spike? (If yes, corroborate).
- If Heatwave, is temperature > 42C?
- If nearby signals confirm the exact same crisis, corroborate.

Produce a JSON output with the verdict ('corroborated', 'partial', or 'unverified'), a confidence score (0-1), and a 1-sentence reasoning.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            verdict: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
            reasoning: { type: Type.STRING },
          },
          required: ["verdict", "confidence", "reasoning"],
        },
      },
    });

    const text = response.text ?? "{}";
    return JSON.parse(text);
  } catch (error: any) {
    console.error(
      "[GeminiAPI] Corroboration API Error:",
      error.message || error,
    );

    // Mock fallback logic if the API key is leaked or quota exceeded
    let verdict: "corroborated" | "partial" | "unverified" = "unverified";
    if (reportContext.category === "flood" && weatherData?.precip > 5)
      verdict = "corroborated";
    if (
      reportContext.category === "accident" &&
      trafficData &&
      trafficData.delayMins > 10
    )
      verdict = "corroborated";

    return {
      verdict,
      confidence: 0.8,
      reasoning:
        "AI API Offline. Basic fallback logic evaluated your report based on weather and traffic data.",
    };
  }
}

export async function generateSyntheticSignals(
  scenario: string,
  weatherData: any,
  trafficData: any,
  count: number = 8,
): Promise<{
  signals: Array<{
    source: "social_media" | "emergency";
    content: string;
    timestamp: string;
    location: { latitude: number; longitude: number; name: string };
    ground_truth_label: "valid" | "fake";
    fake_rationale: string;
  }>;
}> {
  console.log(
    `[GeminiAPI] 🧠 Calling generateSyntheticSignals for ${scenario}...`,
  );

  const prompt = `You are a Synthetic Crisis Data Engine simulating a real-time data firehose for the twin cities of Rawalpindi and Islamabad, Pakistan. 

You will receive real-time JSON data containing current WEATHER and TRAFFIC conditions. Your task is to generate realistic citizen reports (social media posts and 1122 emergency dispatch logs) based on this data.

CRITICAL INSTRUCTION - THE VALIDITY MIX:
To test the robustness of a crisis response AI, you MUST generate a mix of true and fake signals.
1. Valid Signals (approx. 70%): These must perfectly corroborate the real weather and traffic data. If the data shows heavy rain and slow traffic on Murree Road, generate panicked posts about flooding there.
2. Fake/Noise Signals (approx. 30%): Deliberately generate misinformation. This includes:
   - Exaggerations (e.g., claiming a bridge collapsed when traffic is flowing normally).
   - Unrelated panic (e.g., reporting a massive fire or earthquake when none exists).
   - Recycled fake news (e.g., "G-10 is drowning again!" when the weather data shows clear skies).

LANGUAGE & TONE:
Write social media text exactly how Pakistani youth type online: a highly informal mix of Roman Urdu and English. Use local landmarks (Faizabad Interchange, Saddar, NUTECH campus area, Pindi food street, Kashmir Highway, G-10). Include typical typos, slang ("scene off hai", "full block"), and hashtags. Emergency calls should sound like professional but hurried English/Urdu dispatch operator summaries.

OUTPUT FORMAT:
Generate exactly ${count} signals.
You must output STRICT, valid JSON. Include a "ground_truth_label" (valid or fake) and a "fake_rationale" (explaining why it contradicts the real data, or use an empty string if valid).

SCENARIO INSTRUCTION: Focus heavily on signals related to: ${scenario}.
WEATHER DATA: ${JSON.stringify(weatherData)}
TRAFFIC DATA: ${JSON.stringify(trafficData)}`;

  try {
    const response = await getGeminiClient().models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            signals: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  source: { type: Type.STRING },
                  content: { type: Type.STRING },
                  timestamp: { type: Type.STRING },
                  location: {
                    type: Type.OBJECT,
                    properties: {
                      latitude: { type: Type.NUMBER },
                      longitude: { type: Type.NUMBER },
                      name: { type: Type.STRING },
                    },
                    required: ["latitude", "longitude", "name"],
                  },
                  ground_truth_label: { type: Type.STRING },
                  fake_rationale: { type: Type.STRING },
                },
                required: [
                  "source",
                  "content",
                  "timestamp",
                  "location",
                  "ground_truth_label",
                ],
              },
            },
          },
          required: ["signals"],
        },
      },
    });

    const text = response.text ?? '{"signals": []}';
    return JSON.parse(text);
  } catch (error) {
    console.error("[GeminiAPI] Synthetic Data Generation Error:", error);
    return { signals: [] };
  }
}

export { crisisToolDefinitions, getGeminiClient };
