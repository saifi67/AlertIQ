import { KEY_LOCATIONS } from "@/services/api/config";
import { corroborateReport } from "@/services/api/geminiApi";
import {
    fetchGeocoding,
    fetchRoutesTraffic,
} from "@/services/api/googleMapsApi";
import { getWeatherData } from "@/services/api/weatherApi";
import { ReportTicket, useReportStore } from "@/store/reportStore";
import { useSignalStore } from "@/store/signalStore";
import { AgentTrace, AgentTraceStep, type ProcessedSignal } from "./types";

type VerificationPlan = {
  crisisType: string;
  checks: Array<"weather" | "traffic" | "signal">;
  severity: "low" | "medium" | "high" | "critical";
};

function deriveVerificationPlan(report: ReportTicket): VerificationPlan {
  const crisisType = report.category.toLowerCase();

  if (crisisType === "flood") {
    return {
      crisisType: "flood",
      checks: ["weather", "traffic", "signal"],
      severity: "critical",
    };
  }

  if (crisisType === "accident") {
    return {
      crisisType: "accident",
      checks: ["traffic", "signal"],
      severity: "high",
    };
  }

  if (crisisType === "heatwave") {
    return {
      crisisType: "heatwave",
      checks: ["weather", "signal"],
      severity: "critical",
    };
  }

  if (crisisType === "fire") {
    return {
      crisisType: "fire",
      checks: ["signal", "traffic"],
      severity: "critical",
    };
  }

  return {
    crisisType: crisisType || "other",
    checks: ["weather", "traffic", "signal"],
    severity: "medium",
  };
}

function haversineMeters(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const earthRadius = 6371000;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon;

  return 2 * earthRadius * Math.asin(Math.min(1, Math.sqrt(h)));
}

export class CorroborationAgent {
  private trace: AgentTrace;

  constructor(pipelineId: string) {
    this.trace = {
      id: `trace-corrob-${Date.now()}`,
      agentName: "crisis_detection", // Re-using for UI trace rendering
      pipelineId,
      startedAt: Date.now(),
      tokensUsed: 0,
      steps: [],
      status: "running",
    };
  }

  private addTraceStep(
    action: string,
    title: string,
    output: string,
    durationMs: number,
  ) {
    const step: AgentTraceStep = {
      step: this.trace.steps.length + 1,
      action,
      title,
      input: "Citizen Report",
      output,
      timestamp: new Date().toISOString(),
      durationMs,
    };
    this.trace.steps.push(step);
  }

  async verify(report: ReportTicket): Promise<{
    verdict: "corroborated" | "partial" | "unverified";
    confidence: number;
    reasoning: string;
    trace: AgentTrace;
    coordinates: { latitude: number; longitude: number } | null;
  }> {
    const plan = deriveVerificationPlan(report);
    const evidence: string[] = [];
    let lat = report.coordinates?.latitude;
    let lng = report.coordinates?.longitude;
    let locationName = report.location;

    this.addTraceStep(
      "classify_report",
      `Classifying citizen report: ${report.category}`,
      `Verification plan: ${plan.crisisType} → ${plan.checks.join(" + ")}`,
      0,
    );

    // 1. Resolve Location
    const geocodeStart = Date.now();
    if (!lat || !lng) {
      const reportStore = useReportStore.getState();
      reportStore.updateReport(report.id, { verificationStage: "geocoding" });
      const geo = await fetchGeocoding(
        `${report.location}, Islamabad, Pakistan`,
      );
      if (geo) {
        lat = geo.latitude;
        lng = geo.longitude;
        locationName = geo.name || locationName;
        this.addTraceStep(
          "tool_call_geocoding_api",
          `Resolved Location: ${report.location}`,
          `Lat: ${lat}, Lng: ${lng}`,
          Date.now() - geocodeStart,
        );
      } else {
        // Fallback to center
        lat = 33.6844;
        lng = 73.0479;
        this.addTraceStep(
          "tool_call_geocoding_api",
          `Location Not Found: ${report.location}`,
          `Using default Islamabad center`,
          Date.now() - geocodeStart,
        );
      }
    }

    const reportStore = useReportStore.getState();
    reportStore.updateReport(report.id, { verificationStage: "weather" });

    // 2. Parallel API Checks
    const checkStart = Date.now();
    const [weather, traffic] = await Promise.all([
      plan.checks.includes("weather")
        ? getWeatherData("normal", {
            latitude: lat,
            longitude: lng,
            name: locationName,
          })
        : getWeatherData("normal", {
            latitude: lat,
            longitude: lng,
            name: locationName,
          }),
      plan.checks.includes("traffic")
        ? fetchRoutesTraffic(
            lat,
            lng,
            KEY_LOCATIONS.PIMs.latitude,
            KEY_LOCATIONS.PIMs.longitude,
          )
        : Promise.resolve(null),
    ]);

    reportStore.updateReport(report.id, { verificationStage: "traffic" });

    let trafficData = null;
    if (traffic) {
      const delay =
        traffic.trafficDurationSeconds - traffic.standardDurationSeconds;
      trafficData = {
        trafficDurationSeconds: traffic.trafficDurationSeconds,
        standardDurationSeconds: traffic.standardDurationSeconds,
        delayMins: Math.max(0, Math.round(delay / 60)),
      };
      this.addTraceStep(
        "tool_call_routes_api",
        `Traffic Check around ${locationName}`,
        `Delay: ${trafficData.delayMins} mins`,
        Date.now() - checkStart,
      );
      if (trafficData.delayMins >= 20) {
        evidence.push(
          `Traffic delay ${trafficData.delayMins} mins around ${locationName}`,
        );
      }
    }

    if (plan.checks.includes("weather")) {
      this.addTraceStep(
        "tool_call_weather_api",
        `Weather Check at ${locationName}`,
        `Temp: ${weather.temperature}C, Condition: ${weather.condition}, Precip: ${weather.precipitation}mm`,
        Date.now() - checkStart,
      );
      if (weather.precipitation >= 20) {
        evidence.push(
          `Heavy precipitation ${weather.precipitation}mm at ${locationName}`,
        );
      }
      if (weather.temperature >= 42) {
        evidence.push(
          `Extreme heat ${weather.temperature}C at ${locationName}`,
        );
      }
    }

    const nearbyReports = reportStore.reports.filter((item) => {
      if (item.id === report.id || !item.coordinates || !lat || !lng)
        return false;
      const ageHours = (Date.now() - item.timestamp) / (1000 * 60 * 60);
      return (
        ageHours <= 2 &&
        haversineMeters({ latitude: lat, longitude: lng }, item.coordinates) <=
          500
      );
    });

    const nearbySignals: ProcessedSignal[] = useSignalStore
      .getState()
      .signals.filter((signal) => {
        if (!signal.location || !lat || !lng) return false;
        const ageHours =
          (Date.now() - new Date(signal.timestamp).getTime()) /
          (1000 * 60 * 60);
        return (
          ageHours <= 2 &&
          haversineMeters({ latitude: lat, longitude: lng }, signal.location) <=
            500
        );
      });

    const combinedSignals = [
      ...nearbyReports.map((item) => ({
        source: "user_report",
        content: `${item.category}: ${item.description}`,
        time: item.timestamp,
      })),
      ...nearbySignals.map((signal) => ({
        source: signal.source,
        content: signal.normalizedContent,
        time: Date.parse(signal.timestamp),
      })),
    ];

    if (plan.checks.includes("signal")) {
      this.addTraceStep(
        "tool_call_search_api",
        `Nearby report and signal check for ${locationName}`,
        `Found ${nearbyReports.length} nearby reports and ${nearbySignals.length} nearby signals within 500m / 2h`,
        150,
      );
    }

    if (nearbyReports.length >= 2) {
      evidence.push(
        `${nearbyReports.length} nearby reports reinforce the claim`,
      );
    }
    if (nearbySignals.length > 0) {
      evidence.push(
        `${nearbySignals.length} nearby processed signals mention a similar crisis`,
      );
    }

    // 4. Decision
    const decisionStart = Date.now();
    reportStore.updateReport(report.id, { verificationStage: "deciding" });
    const result = await corroborateReport(
      {
        description: report.description,
        category: plan.crisisType,
        location: locationName,
        evidence,
        nearbyReports: nearbyReports.length,
        nearbySignals: nearbySignals.length,
      },
      {
        temp: weather.temperature,
        condition: weather.condition,
        precip: weather.precipitation,
        alerts: weather.alerts.map((alert) => alert.title),
        forecast: weather.forecast.slice(0, 3),
      },
      trafficData,
      combinedSignals,
    );

    this.addTraceStep(
      "gemini_analysis",
      "Corroboration decision",
      `Verdict: ${result.verdict.toUpperCase()} (${(result.confidence * 100).toFixed(0)}%) - ${result.reasoning}`,
      Date.now() - decisionStart,
    );

    reportStore.updateReport(report.id, {
      verificationStage: result.verdict,
      evidence,
    });

    this.trace.status = "completed";
    this.trace.completedAt = Date.now();
    this.trace.duration = this.trace.completedAt - Number(this.trace.startedAt);

    return {
      verdict: result.verdict,
      confidence: result.confidence,
      reasoning: result.reasoning,
      trace: this.trace,
      coordinates: { latitude: lat, longitude: lng },
    };
  }
}
