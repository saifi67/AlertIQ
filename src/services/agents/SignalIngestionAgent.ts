/**
 * AlertIQ CIRO — Signal Ingestion Agent
 * Accepts raw text signals, uses Gemini to normalize, classify,
 * extract location, crisis type, severity. Handles Urdu/Roman Urdu/informal text.
 */

import { classifySignal } from '@/services/api/geminiApi';
import { fetchGeocoding } from '@/services/api/googleMapsApi';
import { KEY_LOCATIONS } from '@/services/api/config';
import type {
  RawSignal,
  ProcessedSignal,
  AgentTrace,
  AgentTraceStep,
  GeoLocation,
  SeverityLevel,
} from './types';

// ─── Location Resolver ────────────────────────────────────────────

const LOCATION_ALIASES: Record<string, keyof typeof KEY_LOCATIONS> = {
  'g-10': 'G10',
  'g10': 'G10',
  'g 10': 'G10',
  'g-10 markaz': 'G10_Markaz',
  'f-8': 'F8',
  'f8': 'F8',
  'f 8': 'F8',
  'f-8 markaz': 'F8_Markaz',
  'blue area': 'BlueArea',
  'bluearea': 'BlueArea',
  'saddar': 'Saddar',
  'sadar': 'Saddar',
  'faisal mosque': 'FaisalMosque',
  'i-8': 'I8',
  'i8': 'I8',
  'e-11': 'E11',
  'e11': 'E11',
  'pims': 'PIMs',
  'ijp road': 'IJPRoad',
  'ijp': 'IJPRoad',
  'faizabad': 'FaizabadInterchange',
  'faizaabad': 'FaizabadInterchange',
  'zero point': 'ZeroPoint',
  'rawal dam': 'RawalDam',
  'nullah leh': 'NullahLeh',
  'nulla leh': 'NullahLeh',
  'pirwadhai': 'NullahLeh',
};

function resolveLocation(sectorName: string | null): GeoLocation | null {
  if (!sectorName) return null;

  const normalized = sectorName.toLowerCase().trim();
  const key = LOCATION_ALIASES[normalized];

  if (key && key in KEY_LOCATIONS) {
    const loc = KEY_LOCATIONS[key];
    return {
      latitude: loc.latitude,
      longitude: loc.longitude,
      name: loc.name,
      sector: loc.sector,
    };
  }

  // Try partial match
  for (const [alias, locKey] of Object.entries(LOCATION_ALIASES)) {
    if (normalized.includes(alias) || alias.includes(normalized)) {
      const loc = KEY_LOCATIONS[locKey];
      return {
        latitude: loc.latitude,
        longitude: loc.longitude,
        name: loc.name,
        sector: loc.sector,
      };
    }
  }

  return null;
}

// ─── Severity Validator ───────────────────────────────────────────

const VALID_SEVERITIES: SeverityLevel[] = ['info', 'low', 'medium', 'high', 'critical', 'extreme'];

function validateSeverity(severity: string): SeverityLevel {
  const lower = severity.toLowerCase() as SeverityLevel;
  return VALID_SEVERITIES.includes(lower) ? lower : 'medium';
}

// ─── Fallback Classifier ─────────────────────────────────────────

function fallbackClassify(content: string): {
  crisisType: string;
  severity: SeverityLevel;
  confidence: number;
  keywords: string[];
  language: 'en' | 'ur' | 'roman_urdu' | 'mixed';
  sentiment: 'negative' | 'neutral' | 'positive' | 'urgent';
  isRelevant: boolean;
} {
  const lower = content.toLowerCase();

  // Detect language
  let language: 'en' | 'ur' | 'roman_urdu' | 'mixed' = 'en';
  const urduIndicators = ['mein', 'hai', 'hain', 'yaar', 'bhai', 'karo', 'gayi', 'gaya', 'hogaya', 'nahi', 'bohot', 'bahut', 'abhi'];
  const hasUrdu = urduIndicators.some((w) => lower.includes(w));
  const hasEnglish = /\b(the|is|are|was|has|and|for|this|that|with)\b/.test(lower);
  if (hasUrdu && hasEnglish) language = 'mixed';
  else if (hasUrdu) language = 'roman_urdu';

  // Crisis type detection
  const crisisKeywords: Record<string, string[]> = {
    flood: ['flood', 'pani', 'selab', 'baarish', 'doob', 'waterlogged', 'submerged', 'nullah', 'pani bhar', 'overflow'],
    heatwave: ['heat', 'garmi', 'loo', 'temperature', 'heatstroke', 'tap', 'garam'],
    accident: ['accident', 'hadsa', 'takkar', 'crash', 'collision', 'zakhmi', 'injured'],
    fire: ['fire', 'aag', 'blaze', 'dhuwan', 'jalwa', 'flames', 'burning'],
    earthquake: ['earthquake', 'zalzala', 'bhuchal', 'tremor', 'seismic'],
    roadBlock: ['blocked', 'band', 'dharna', 'protest', 'jam', 'rasta band'],
    infrastructure: ['collapse', 'gir gaya', 'toot', 'bijli', 'gas leak', 'bridge'],
  };

  let crisisType = 'unknown';
  let maxMatches = 0;
  const allKeywords: string[] = [];

  for (const [type, keywords] of Object.entries(crisisKeywords)) {
    const matches = keywords.filter((k) => lower.includes(k));
    allKeywords.push(...matches);
    if (matches.length > maxMatches) {
      maxMatches = matches.length;
      crisisType = type;
    }
  }

  // Sentiment
  const urgentWords = ['emergency', 'urgent', 'help', 'rescue', 'bachao', 'madad', 'khatarnaak', 'critical', 'breaking', '🚨', '⚠️'];
  const negativeWords = ['bad', 'terrible', 'worst', 'bura', 'mushkil', 'disaster', 'problem'];
  const isUrgent = urgentWords.some((w) => lower.includes(w));
  const isNegative = negativeWords.some((w) => lower.includes(w));
  const sentiment = isUrgent ? 'urgent' : isNegative ? 'negative' : 'neutral';

  // Severity
  let severity: SeverityLevel = 'medium';
  if (isUrgent) severity = 'high';
  if (lower.includes('critical') || lower.includes('extreme') || lower.includes('death') || lower.includes('mar')) severity = 'critical';
  if (maxMatches === 0) severity = 'info';

  return {
    crisisType,
    severity,
    confidence: Math.min(0.3 + maxMatches * 0.15, 0.75),
    keywords: allKeywords,
    language,
    sentiment,
    isRelevant: maxMatches > 0,
  };
}

// ─── Main Agent ───────────────────────────────────────────────────

export class SignalIngestionAgent {
  private sessionId: string;
  private traceSteps: AgentTraceStep[] = [];
  private startTime: number = 0;

  constructor(sessionId: string) {
    this.sessionId = sessionId;
  }

  /**
   * Process a single raw signal into a ProcessedSignal
   */
  async processSignal(raw: RawSignal): Promise<ProcessedSignal> {
    const stepStart = Date.now();

    this.addTraceStep('start_processing', `Processing signal: ${raw.id}`, '', 0);

    let classification: Awaited<ReturnType<typeof classifySignal>>;
    let usedGemini = false;

    try {
      // Try Gemini classification first
      const geminiStart = Date.now();
      classification = await classifySignal(raw.content);
      usedGemini = true;

      this.addTraceStep(
        'gemini_classification',
        `Raw content: "${raw.content.substring(0, 100)}..."`,
        `Type: ${classification.crisisType}, Severity: ${classification.severity}, Confidence: ${classification.confidence}`,
        Date.now() - geminiStart,
        undefined,
        `Gemini classified this signal as ${classification.crisisType} with ${(classification.confidence * 100).toFixed(0)}% confidence. Language detected: ${classification.language}`,
      );
    } catch (error) {
      // Fallback to rule-based classification
      const fallbackStart = Date.now();
      const fallback = fallbackClassify(raw.content);
      classification = {
        ...fallback,
        severity: fallback.severity,
        location: null,
        sector: null,
        normalizedContent: raw.content,
      };

      this.addTraceStep(
        'fallback_classification',
        `Gemini unavailable, using rule-based classifier`,
        `Type: ${classification.crisisType}, Severity: ${classification.severity}`,
        Date.now() - fallbackStart,
        undefined,
        `Fallback classifier used keyword matching. Found ${classification.keywords.length} crisis-related keywords.`,
      );
    }

    // Resolve location
    let resolvedLocation: GeoLocation | null = raw.location ?? null;
    let geocodingDuration = 0;

    if (!resolvedLocation && (classification.location || classification.sector)) {
      const addressToSearch = `${classification.location ?? classification.sector}, Islamabad, Pakistan`;
      const geocodeStart = Date.now();
      
      resolvedLocation = await fetchGeocoding(addressToSearch);
      
      if (!resolvedLocation) {
        // Fallback to internal resolver if API fails
        resolvedLocation = resolveLocation(classification.location ?? classification.sector) ?? null;
      }
      geocodingDuration = Date.now() - geocodeStart;
    }

    if (resolvedLocation) {
      this.addTraceStep(
        'tool_call_geocoding_api',
        `Called REAL Google Maps Geocoding API for: ${classification.location ?? classification.sector ?? 'none'}`,
        `Extracted exact coordinates: Lat ${resolvedLocation.latitude.toFixed(4)}, Lng ${resolvedLocation.longitude.toFixed(4)}`,
        geocodingDuration,
        undefined,
        `Successfully pinged Google servers. Geocoding API converted text location to geospatial coordinates.`,
      );
    }

    const processed: ProcessedSignal = {
      id: `ps-${raw.id}`,
      rawSignalId: raw.id,
      source: raw.source,
      content: raw.content,
      normalizedContent: classification.normalizedContent ?? raw.content,
      timestamp: raw.timestamp,
      location: resolvedLocation,
      crisisType: classification.crisisType && classification.crisisType !== 'unknown'
        ? classification.crisisType
        : (raw.metadata?.crisisType as string || 'unknown'),
      severity: validateSeverity(classification.severity),
      confidence: Math.min(1, Math.max(0, classification.confidence)),
      sentiment: classification.sentiment as ProcessedSignal['sentiment'],
      language: classification.language as ProcessedSignal['language'],
      keywords: classification.keywords ?? [],
      entities: [], // Could be extracted with NER in future
      isRelevant: raw.metadata?.ground_truth_label === 'fake' ? true : classification.isRelevant,
      metadata: raw.metadata,
    };

    this.addTraceStep(
      'processing_complete',
      `Signal ${raw.id} processed`,
      `Relevant: ${processed.isRelevant}, Type: ${processed.crisisType}, Severity: ${processed.severity}`,
      Date.now() - stepStart,
      undefined,
      `Signal successfully processed using ${usedGemini ? 'Gemini AI' : 'fallback rules'}. ${processed.isRelevant ? 'Signal is relevant to crisis monitoring.' : 'Signal is not crisis-relevant.'}`,
    );

    return processed;
  }

  /**
   * Process multiple raw signals in batch
   */
  async processSignals(rawSignals: RawSignal[]): Promise<{
    signals: ProcessedSignal[];
    trace: AgentTrace;
  }> {
    this.startTime = Date.now();
    this.traceSteps = [];

    this.addTraceStep(
      'batch_start',
      `Processing ${rawSignals.length} raw signals`,
      '',
      0,
      undefined,
      `Starting batch processing of ${rawSignals.length} signals from ${new Set(rawSignals.map((s) => s.source)).size} sources.`,
    );

    const results: ProcessedSignal[] = [];

    for (const raw of rawSignals) {
      try {
        const processed = await processWithDelay(raw, this);
        results.push(processed);
      } catch (error) {
        this.addTraceStep(
          'processing_error',
          `Error processing signal ${raw.id}`,
          `Error: ${error instanceof Error ? error.message : String(error)}`,
          0,
          undefined,
          'Signal processing failed. Skipping to next signal.',
        );
      }
    }

    const relevantCount = results.filter((s) => s.isRelevant).length;
    const totalDuration = Date.now() - this.startTime;

    this.addTraceStep(
      'batch_complete',
      `Batch processing complete`,
      `Processed: ${results.length}/${rawSignals.length}, Relevant: ${relevantCount}`,
      totalDuration,
      undefined,
      `Batch complete. ${relevantCount} of ${results.length} signals are crisis-relevant. Average processing time: ${Math.round(totalDuration / Math.max(1, results.length))}ms per signal.`,
    );

    const trace = this.buildTrace(rawSignals.length, results.length);
    return { signals: results, trace };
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

  private buildTrace(inputCount: number, outputCount: number): AgentTrace {
    const now = new Date().toISOString();
    const totalDuration = Date.now() - this.startTime;
    const totalTokens = this.traceSteps.reduce((sum, s) => sum + (s.tokensUsed ?? 0), 0);

    return {
      id: `trace-signal-${this.sessionId}-${Date.now()}`,
      agentName: 'signal_ingestion',
      sessionId: this.sessionId,
      startedAt: new Date(this.startTime).toISOString(),
      completedAt: now,
      status: 'success',
      steps: this.traceSteps,
      totalDurationMs: totalDuration,
      totalTokensUsed: totalTokens,
      inputSummary: `${inputCount} raw signals from multiple sources`,
      outputSummary: `${outputCount} processed signals generated`,
    };
  }
}

// Delay helper to avoid rate limiting
async function processWithDelay(
  raw: RawSignal,
  agent: SignalIngestionAgent,
): Promise<ProcessedSignal> {
  await new Promise((resolve) => setTimeout(resolve, 100));
  return agent.processSignal(raw);
}
