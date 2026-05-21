import { classifySignal } from "@/services/api/geminiApi";

export interface ParsedReport {
  category: string;
  severity: string;
  location: string;
  confidence: number;
}

const LOCATION_HINTS: Array<{ pattern: RegExp; location: string }> = [
  {
    pattern: /\bnutech\b|national university of technology/i,
    location: "NUTECH campus area, Islamabad",
  },
  {
    pattern: /\bg-?10\b|g-10 markaz/i,
    location: "G-10 Markaz, Islamabad",
  },
  {
    pattern: /\bf-?8\b|f-8 markaz/i,
    location: "F-8 Markaz, Islamabad",
  },
  {
    pattern: /blue area/i,
    location: "Blue Area, Islamabad",
  },
  {
    pattern: /saddar|sadar/i,
    location: "Saddar, Rawalpindi",
  },
  {
    pattern: /faizabad/i,
    location: "Faizabad Interchange, Islamabad",
  },
  {
    pattern: /ijp road/i,
    location: "IJP Road, Rawalpindi",
  },
];

function inferLocationFromText(text: string): string | null {
  for (const hint of LOCATION_HINTS) {
    if (hint.pattern.test(text)) {
      return hint.location;
    }
  }

  return null;
}

function normalizeKnownLocation(location: string, text: string): string {
  const inferredLocation = inferLocationFromText(text);
  if (inferredLocation) {
    return inferredLocation;
  }

  const cleanedLocation = location.trim();
  if (!cleanedLocation || cleanedLocation.toLowerCase() === "islamabad") {
    return "Islamabad";
  }

  return cleanedLocation;
}

export class ReportAgent {
  /**
   * Analyzes free text (and optionally an image) to extract crisis category, severity, and location.
   */
  async analyzeRawText(
    text: string,
    base64Image?: string,
  ): Promise<ParsedReport> {
    try {
      const result = await classifySignal(text, base64Image);
      const normalizedLocation = normalizeKnownLocation(
        result.location || "",
        text,
      );

      return {
        category: result.crisisType || "unknown",
        severity: result.severity || "medium",
        location: normalizedLocation,
        confidence: result.confidence || 0.5,
      };
    } catch (error) {
      console.error("[ReportAgent] Failed to parse text:", error);
      return {
        category: "unknown",
        severity: "medium",
        location: normalizeKnownLocation("Islamabad", text),
        confidence: 0,
      };
    }
  }
}

export const reportAgent = new ReportAgent();
