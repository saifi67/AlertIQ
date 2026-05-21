/**
 * AlertIQ — GROQ Responses integration
 *
 * Uses the GROQ Responses HTTP API (compatible with OpenAI Responses-style)
 * to request structured output from a model. The function attempts to parse
 * a JSON response from the model; if that fails, it falls back to a local
 * heuristic classifier to preserve the existing app flow.
 */

import { GROQ_API_KEY, GROQ_API_URL } from "./config";

const DEFAULT_MODEL = "openai/gpt-oss-20b";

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
  console.log("[GROQ API] Calling Responses API", GROQ_API_URL);

  if (!GROQ_API_KEY) {
    console.warn("[GROQ API] No GROQ_API_KEY configured; using local fallback");
    return localFallback(rawContent);
  }

  try {
    const endpoint = `${GROQ_API_URL.replace(/\/$/, "")}/responses`;
    const body: any = {
      model: DEFAULT_MODEL,
      input: rawContent,
    };

    if (base64Image)
      body.image = { mime_type: "image/jpeg", data: base64Image };

    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const txt = await res.text();
      console.warn("[GROQ API] non-2xx response:", res.status, txt);
      return localFallback(rawContent);
    }

    const j = await res.json();

    // The GROQ Responses SDK exposes `output_text` in some SDKs; try common locations
    const outputText =
      j.output_text ||
      (Array.isArray(j.output) && j.output[0]?.content?.[0]?.text) ||
      (j.output && typeof j.output === "string" && j.output) ||
      null;

    if (outputText) {
      try {
        const parsed = JSON.parse(outputText);
        return parsed;
      } catch (e) {
        // If the model returned plain text, attempt to extract JSON blob inside text
        const jsonMatch = outputText.match(/\{[\s\S]*\}/m);
        if (jsonMatch) {
          try {
            return JSON.parse(jsonMatch[0]);
          } catch (ee) {
            console.warn("[GROQ API] JSON parse failed on extracted blob", ee);
          }
        }
      }
    }

    // If we couldn't parse a structured response, fall back to local heuristics
    console.warn(
      "[GROQ API] Could not parse structured output — using fallback",
    );
    return localFallback(rawContent);
  } catch (error: any) {
    console.error("[GROQ API] Request error:", error?.message || error);
    return localFallback(rawContent);
  }
}

function localFallback(rawContent: string) {
  const upper = rawContent.toUpperCase();

  const locationHints: Record<string, string> = {
    NUTECH: "NUTECH",
    "G-10": "G-10",
    G10: "G-10",
    "F-8": "F-8",
    FAIZABAD: "Faizabad Interchange",
    SADDAR: "Saddar",
    PIMS: "PIMS Hospital",
    "BLUE AREA": "Blue Area",
  };

  let location: string | null = null;
  let sector: string | null = null;
  for (const k of Object.keys(locationHints)) {
    if (upper.includes(k)) {
      location = locationHints[k];
      sector = locationHints[k];
      break;
    }
  }

  const tokens = rawContent
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 4)
    .slice(0, 8);

  const confidence = location ? 0.6 : 0.35;

  return {
    crisisType: inferCrisisType(upper),
    severity: inferSeverity(upper),
    confidence,
    location,
    sector,
    sentiment: inferSentiment(upper),
    language: detectLanguage(upper),
    keywords: tokens,
    normalizedContent: rawContent,
    isRelevant: confidence > 0.4,
  };
}

function inferCrisisType(text: string) {
  if (text.includes("FIRE") || text.includes("DHAAR") || text.includes("AAG"))
    return "fire";
  if (
    text.includes("FLOOD") ||
    text.includes("PAANI") ||
    text.includes("PAANI B")
  )
    return "flood";
  if (
    text.includes("ACCIDENT") ||
    text.includes("CRASH") ||
    text.includes("COLLISION")
  )
    return "accident";
  if (text.includes("EARTHQUAKE") || text.includes("ZILZALA"))
    return "earthquake";
  return "unknown";
}

function inferSeverity(text: string) {
  if (
    text.includes("KILL") ||
    text.includes("DEAD") ||
    text.includes("CRITICAL")
  )
    return "critical";
  if (
    text.includes("HIGH") ||
    text.includes("MAJOR") ||
    text.includes("SEVERE")
  )
    return "high";
  if (text.includes("MEDIUM") || text.includes("ISSUE")) return "medium";
  return "low";
}

function inferSentiment(text: string) {
  if (
    text.includes("HELP") ||
    text.includes("EMERGENCY") ||
    text.includes("SOS")
  )
    return "urgent";
  if (text.includes("PLEASE") || text.includes("REQUEST")) return "negative";
  return "neutral";
}

function detectLanguage(text: string) {
  const urduWords = ["PAANI", "AAG", "ZILZALA", "MUSHKIL", "BHAR", "NUTECH"];
  const found = urduWords.filter((w) => text.includes(w));
  return found.length > 0 ? "roman_urdu" : "en";
}

export default { classifySignal };
