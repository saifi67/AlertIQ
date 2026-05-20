/**
 * AlertIQ CIRO — Mock Data Generator Agent
 * Uses Gemini AI to generate realistic, scenario-specific mock data.
 * Falls back to static data if Gemini is unavailable.
 * All data is Pakistan/Islamabad-specific.
 */

import { getEmergencyTickets } from "@/services/api/emergencyApi";
import {
  generateMockData,
  generateSyntheticSignals,
} from "@/services/api/geminiApi";
import {
  getSocialMediaPosts,
  postsToRawSignals,
} from "@/services/api/socialMediaApi";
import { getTrafficData } from "@/services/api/trafficApi";
import { getWeatherData } from "@/services/api/weatherApi";
import type {
  AgentTrace,
  AgentTraceStep,
  EmergencyTicket,
  MockScenario,
  RawSignal,
  ScenarioConfig,
  SocialMediaPost,
  TrafficData,
  WeatherData,
} from "./types";

// ─── News Headlines (Static Fallback) ─────────────────────────────

interface NewsHeadline {
  id: string;
  source: string;
  title: string;
  summary: string;
  timestamp: string;
  url: string;
}

const STATIC_NEWS: Record<string, NewsHeadline[]> = {
  flood: [
    {
      id: "news-flood-001",
      source: "Dawn News",
      title:
        "Heavy rainfall causes urban flooding in twin cities, NDMA issues red alert",
      summary:
        "Continuous torrential rain in Islamabad and Rawalpindi has caused widespread urban flooding. NDMA has issued a red alert as Nullah Leh reaches danger level. Over 200 families displaced in Rawalpindi. Schools closed in ICT.",
      timestamp: new Date().toISOString(),
      url: "https://dawn.com",
    },
    {
      id: "news-flood-002",
      source: "Geo News",
      title: "Rescue 1122 rescues 50 families from G-10 and I-8 flooding",
      summary:
        "Rescue 1122 teams have rescued over 50 families from waterlogged areas in G-10 Markaz and I-8 sector. Multiple underpasses submerged. Army deployment requested for Nullah Leh rescue operations.",
      timestamp: new Date(Date.now() - 1800000).toISOString(),
      url: "https://geo.tv",
    },
    {
      id: "news-flood-003",
      source: "ARY News",
      title: "IJP Road completely submerged, Rawalpindi traffic at standstill",
      summary:
        "IJP Road between Pirwadhai and Faizabad completely underwater after Nullah Leh overflow. Commissioner Rawalpindi declares emergency. Citizens advised to avoid all non-essential travel.",
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      url: "https://arynews.tv",
    },
    {
      id: "news-flood-004",
      source: "The News",
      title:
        "PMD records 200mm rainfall in Islamabad — highest in decade for May",
      summary:
        "Pakistan Meteorological Department recorded 200mm rainfall in last 12 hours across Islamabad. More rain expected. Federal government activates National Disaster Response Plan.",
      timestamp: new Date(Date.now() - 5400000).toISOString(),
      url: "https://thenews.com.pk",
    },
    {
      id: "news-flood-005",
      source: "Express Tribune",
      title:
        "CDA admits drainage system failure as G-10, I-8 flooded within hours",
      summary:
        "Capital Development Authority faces criticism as poorly maintained drainage system fails to handle rainfall. G-10 Markaz and I-8 underpass flooded within 2 hours of rain starting.",
      timestamp: new Date(Date.now() - 7200000).toISOString(),
      url: "https://tribune.com.pk",
    },
  ],
  heatwave: [
    {
      id: "news-heat-001",
      source: "Dawn News",
      title: "Islamabad records 47.2°C — highest temperature in 15 years",
      summary:
        "Pakistan Meteorological Department records 47.2°C in Islamabad, highest in 15 years. Red alert issued for heatstroke. 12 cases reported at PIMS and Polyclinic. Outdoor labour suspended by CDA.",
      timestamp: new Date().toISOString(),
      url: "https://dawn.com",
    },
    {
      id: "news-heat-002",
      source: "Geo News",
      title: "IESCO loadshedding worsens heatwave impact, citizens protest",
      summary:
        "Extended loadshedding during extreme heat triggers protests in F-8 and G-10. IESCO reports transformer failures. Emergency declared at government hospitals.",
      timestamp: new Date(Date.now() - 2700000).toISOString(),
      url: "https://geo.tv",
    },
    {
      id: "news-heat-003",
      source: "The News",
      title: "CDA sets up 15 heat relief camps across Islamabad",
      summary:
        "Capital Development Authority establishes heat relief camps with free water, ORS, and shade at major locations including G-10, F-8, Blue Area, and I-8.",
      timestamp: new Date(Date.now() - 5400000).toISOString(),
      url: "https://thenews.com.pk",
    },
  ],
  accident: [
    {
      id: "news-acc-001",
      source: "Dawn News",
      title:
        "Major bus accident at Faizabad Interchange — 8 injured, 3 critical",
      summary:
        "A passenger bus lost brake control at Faizabad Interchange and crashed into two cars. 8 people injured, 3 in critical condition shifted to PIMS Trauma Center. Traffic diverted.",
      timestamp: new Date().toISOString(),
      url: "https://dawn.com",
    },
    {
      id: "news-acc-002",
      source: "ARY News",
      title:
        "PIMS urgently needs B+ and O- blood donations after Faizabad accident",
      summary:
        "PIMS Blood Bank issues urgent appeal for Type B+ and O- blood donations following major accident at Faizabad. 3 patients in ICU requiring transfusions.",
      timestamp: new Date(Date.now() - 1200000).toISOString(),
      url: "https://arynews.tv",
    },
  ],
  normal: [
    {
      id: "news-norm-001",
      source: "Dawn News",
      title: "PMD forecasts scattered rain in Islamabad over next 48 hours",
      summary:
        "Pakistan Meteorological Department forecasts scattered thundershowers in Islamabad/Rawalpindi. Temperature expected between 32-36°C. No severe weather warnings.",
      timestamp: new Date().toISOString(),
      url: "https://dawn.com",
    },
  ],
};

// ─── Main Agent ───────────────────────────────────────────────────

export class MockDataGeneratorAgent {
  private sessionId: string;
  private traceSteps: AgentTraceStep[] = [];
  private startTime: number = 0;

  constructor(sessionId: string) {
    this.sessionId = sessionId;
  }

  /**
   * Generate a complete mock data set for a given scenario
   */
  async generateScenarioData(config: ScenarioConfig): Promise<{
    rawSignals: RawSignal[];
    socialPosts: SocialMediaPost[];
    weatherData: WeatherData;
    trafficData: TrafficData;
    emergencyTickets: EmergencyTicket[];
    newsHeadlines: NewsHeadline[];
    trace: AgentTrace;
  }> {
    this.startTime = Date.now();
    this.traceSteps = [];

    this.addTraceStep(
      "generation_start",
      `Scenario: ${config.scenario}, Intensity: ${config.intensity}, Location: ${config.location.name ?? "Islamabad"}`,
      "",
      0,
      undefined,
      `Starting mock data generation for ${config.scenario} scenario at ${config.intensity} intensity. Time: ${config.timeOfDay}.`,
    );

    // 1. Fetch real weather, traffic, and news data first
    const [weatherData, trafficData, newsHeadlines] = await Promise.all([
      this.generateWeatherData(config.scenario),
      this.generateTrafficData(config.scenario),
      this.generateNewsHeadlines(config.scenario),
    ]);

    // 2. Generate Synthetic Signals based on the weather/traffic
    let socialPosts: SocialMediaPost[] = [];
    let emergencyTickets: EmergencyTicket[] = [];
    let syntheticRawSignals: RawSignal[] = [];

    const synthResult = await generateSyntheticSignals(
      config.scenario,
      weatherData,
      trafficData,
      10,
    );

    if (synthResult.signals && synthResult.signals.length > 0) {
      synthResult.signals.forEach((signal, idx) => {
        const rawSignal: RawSignal = {
          id: `sig-synth-${Date.now()}-${idx}`,
          source: signal.source,
          content: signal.content,
          timestamp: signal.timestamp,
          location: signal.location,
          metadata: {
            ground_truth_label: signal.ground_truth_label,
            fake_rationale: signal.fake_rationale,
            generated_via: "gemini_synthetic_engine",
          },
        };

        syntheticRawSignals.push(rawSignal);

        if (signal.source === "social_media") {
          socialPosts.push({
            id: `smp-synth-${Date.now()}-${idx}`,
            platform: "twitter",
            author: "Citizen",
            authorHandle: "@citizen_rep",
            content: signal.content,
            language: "mixed",
            timestamp: signal.timestamp,
            location: signal.location,
            locationMention: signal.location.name,
            likes: Math.floor(Math.random() * 100),
            shares: Math.floor(Math.random() * 50),
            comments: Math.floor(Math.random() * 20),
            hashtags: ["AlertIQ", config.scenario],
            sentiment: "neutral",
            crisisRelevance: 0.9,
            verified: signal.ground_truth_label === "valid",
          });
        } else if (signal.source === "emergency") {
          emergencyTickets.push({
            id: `emg-synth-${Date.now()}-${idx}`,
            ticketNumber: `R1122-${Date.now()}-${idx}`,
            crisisId: `mock-crisis-${Date.now()}-${idx}`,
            type: config.scenario,
            severity: "high",
            location: signal.location,
            description: signal.content,
            status: "dispatched",
            createdAt: signal.timestamp,
            updatedAt: signal.timestamp,
            assignedUnits: [
              {
                id: `unit-synth-${Date.now()}-${idx}`,
                type: "rescue",
                callSign: "Rescue-1122-Unit-1",
                location: signal.location,
                status: "dispatched",
                etaMinutes: 6,
                personnel: 4,
              },
            ],
            callLog: [
              {
                timestamp: signal.timestamp,
                action: "ticket_created",
                operator: "Mock Generator",
                notes:
                  "Synthetic emergency ticket generated from mock data engine",
              },
            ],
          });
        }
      });
    } else {
      socialPosts = await this.generateSocialPosts(config.scenario);
      emergencyTickets = await this.generateEmergencyTickets(config.scenario);
      syntheticRawSignals = postsToRawSignals(socialPosts);
    }

    const weatherSignal: RawSignal = {
      id: `sig-weather-${Date.now()}`,
      source: "weather",
      content: `Weather Alert: ${weatherData.condition}. Temp: ${weatherData.temperature}°C, Precipitation: ${weatherData.precipitation}mm, Wind: ${weatherData.windSpeed}km/h. ${weatherData.alerts.map((alert) => alert.title).join(". ")}`,
      timestamp: weatherData.timestamp,
      metadata: {
        temperature: weatherData.temperature,
        precipitation: weatherData.precipitation,
        alerts: weatherData.alerts.length,
      },
      location: weatherData.location,
    };

    const trafficSignals: RawSignal[] = trafficData.incidents.map(
      (incident, idx) => ({
        id: `sig-traffic-${Date.now()}-${idx}`,
        source: "traffic" as const,
        content: `Traffic Incident: ${incident.description}. Severity: ${incident.severity}. Affected roads: ${incident.affectedRoads.join(", ")}`,
        timestamp: incident.startTime,
        metadata: {
          type: incident.type,
          severity: incident.severity,
          affectedRoads: incident.affectedRoads,
        },
        location: incident.location,
      }),
    );

    const newsSignals: RawSignal[] = newsHeadlines.map((news) => ({
      id: `sig-news-${news.id}`,
      source: "news" as const,
      content: `${news.source}: ${news.title}. ${news.summary}`,
      timestamp: news.timestamp,
      metadata: {
        source: news.source,
        url: news.url,
      },
    }));

    const rawSignals: RawSignal[] = [
      ...syntheticRawSignals,
      weatherSignal,
      ...trafficSignals,
      ...newsSignals,
    ];

    const totalDuration = Date.now() - this.startTime;
    const socialSignalCount = syntheticRawSignals.filter(
      (signal) => signal.source === "social_media",
    ).length;

    this.addTraceStep(
      "generation_complete",
      "All data types generated",
      `Total raw signals: ${rawSignals.length} (Social: ${socialSignalCount}, Weather: 1, Traffic: ${trafficSignals.length}, News: ${newsSignals.length})`,
      totalDuration,
      undefined,
      `Mock data generation complete. Generated ${rawSignals.length} raw signals, ${socialPosts.length} social posts, ${trafficData.incidents.length} traffic incidents, ${emergencyTickets.length} emergency tickets, and ${newsHeadlines.length} news headlines. Total time: ${totalDuration}ms.`,
    );

    const trace = this.buildTrace(config, rawSignals.length);

    return {
      rawSignals,
      socialPosts,
      weatherData,
      trafficData,
      emergencyTickets,
      newsHeadlines,
      trace,
    };
  }

  // ─── Data Type Generators ───────────────────────────────────────

  private async generateSocialPosts(
    scenario: MockScenario,
  ): Promise<SocialMediaPost[]> {
    const start = Date.now();
    let posts: SocialMediaPost[];
    let source = "static";

    try {
      // Try Gemini-generated posts first (would parse them into SocialMediaPost[])
      // For now, fall back to pre-built realistic posts since parsing raw Gemini
      // JSON into our exact type is fragile
      posts = await getSocialMediaPosts(scenario);
      source = "static_mock";
    } catch (error) {
      posts = await getSocialMediaPosts("normal");
      source = "fallback";
    }

    this.addTraceStep(
      "social_posts_generated",
      `Scenario: ${scenario}`,
      `${posts.length} posts generated (source: ${source})`,
      Date.now() - start,
      undefined,
      `Generated ${posts.length} social media posts. Languages: ${[...new Set(posts.map((p) => p.language))].join(", ")}. Platforms: ${[...new Set(posts.map((p) => p.platform))].join(", ")}.`,
    );

    return posts;
  }

  private async generateWeatherData(
    scenario: MockScenario,
  ): Promise<WeatherData> {
    const start = Date.now();
    const data = await getWeatherData(scenario);

    this.addTraceStep(
      "weather_data_generated",
      `Scenario: ${scenario}`,
      `Temp: ${data.temperature}°C, Condition: ${data.condition}, Alerts: ${data.alerts.length}`,
      Date.now() - start,
      undefined,
      `Weather data generated. ${data.alerts.length} active alerts. Precipitation: ${data.precipitation}mm.`,
    );

    return data;
  }

  private async generateTrafficData(
    scenario: MockScenario,
  ): Promise<TrafficData> {
    const start = Date.now();
    const data = await getTrafficData(scenario);

    this.addTraceStep(
      "traffic_data_generated",
      `Scenario: ${scenario}`,
      `Congestion: ${data.overallCongestion}, Incidents: ${data.incidents.length}, Routes: ${data.routes.length}`,
      Date.now() - start,
      undefined,
      `Traffic data generated. Overall congestion: ${data.overallCongestion}. ${data.incidents.length} incidents on ${data.routes.length} monitored routes.`,
    );

    return data;
  }

  private async generateEmergencyTickets(
    scenario: MockScenario,
  ): Promise<EmergencyTicket[]> {
    const start = Date.now();
    const tickets = await getEmergencyTickets(scenario);

    this.addTraceStep(
      "emergency_tickets_generated",
      `Scenario: ${scenario}`,
      `${tickets.length} tickets generated`,
      Date.now() - start,
      undefined,
      `Generated ${tickets.length} Rescue 1122 dispatch tickets with ${tickets.reduce((sum, t) => sum + t.assignedUnits.length, 0)} assigned units.`,
    );

    return tickets;
  }

  private async generateNewsHeadlines(
    scenario: MockScenario,
  ): Promise<NewsHeadline[]> {
    const start = Date.now();
    let headlines: NewsHeadline[];
    let source = "static";

    try {
      // Try Gemini for news generation
      const geminiData = (await generateMockData(scenario, "news", 5)) as any[];
      if (Array.isArray(geminiData) && geminiData.length > 0) {
        headlines = geminiData.map((item: any, idx: number) => ({
          id: `news-gemini-${Date.now()}-${idx}`,
          source: item.source ?? "Dawn News",
          title: item.title ?? item.headline ?? "Breaking News",
          summary: item.summary ?? item.description ?? "",
          timestamp: new Date().toISOString(),
          url: item.url ?? "#",
        }));
        source = "gemini";
      } else {
        headlines = STATIC_NEWS[scenario] ?? STATIC_NEWS.normal ?? [];
      }
    } catch {
      headlines = STATIC_NEWS[scenario] ?? STATIC_NEWS.normal ?? [];
      source = "static_fallback";
    }

    this.addTraceStep(
      "news_generated",
      `Scenario: ${scenario}`,
      `${headlines.length} headlines (source: ${source})`,
      Date.now() - start,
      undefined,
      `Generated ${headlines.length} news headlines from ${source}. Sources: ${[...new Set(headlines.map((h) => h.source))].join(", ")}.`,
    );

    return headlines;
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

  private buildTrace(config: ScenarioConfig, signalCount: number): AgentTrace {
    const now = new Date().toISOString();
    return {
      id: `trace-mockgen-${this.sessionId}-${Date.now()}`,
      agentName: "mock_generator",
      sessionId: this.sessionId,
      startedAt: new Date(this.startTime).toISOString(),
      completedAt: now,
      status: "success",
      steps: this.traceSteps,
      totalDurationMs: Date.now() - this.startTime,
      totalTokensUsed: this.traceSteps.reduce(
        (sum, s) => sum + (s.tokensUsed ?? 0),
        0,
      ),
      inputSummary: `Scenario: ${config.scenario} (${config.intensity}) at ${config.location.name ?? "Islamabad"}`,
      outputSummary: `${signalCount} raw signals generated from multiple sources`,
    };
  }
}
