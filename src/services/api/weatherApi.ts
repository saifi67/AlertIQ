/**
 * AlertIQ CIRO — Weather API Service
 * OpenWeatherMap integration with realistic Pakistan mock data.
 */

import type {
    GeoLocation,
    MockScenario,
    WeatherAlert,
    WeatherData,
    WeatherForecastItem,
} from "@/services/agents/types";
import {
    API_TIMEOUTS,
    ISLAMABAD_CENTER,
    OPENWEATHER_API_KEY,
    OPENWEATHER_BASE_URL,
    USE_MOCK_WEATHER,
} from "./config";

// ─── Real API ─────────────────────────────────────────────────────

async function fetchRealWeather(
  lat: number,
  lon: number,
): Promise<WeatherData | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUTS.weather);

  try {
    console.log(
      `[OpenWeatherAPI] 🌤️ Fetching real weather data for Lat: ${lat}, Lng: ${lon}...`,
    );
    if (!OPENWEATHER_API_KEY) {
      console.warn(
        "[OpenWeatherAPI] Missing API key; falling back to mock weather data.",
      );
      return null;
    }

    const [currentRes, forecastRes] = await Promise.all([
      fetch(
        `${OPENWEATHER_BASE_URL}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${OPENWEATHER_API_KEY}`,
        { signal: controller.signal },
      ),
      fetch(
        `${OPENWEATHER_BASE_URL}/forecast?lat=${lat}&lon=${lon}&units=metric&cnt=6&appid=${OPENWEATHER_API_KEY}`,
        { signal: controller.signal },
      ),
    ]);

    if (!currentRes.ok || !forecastRes.ok) {
      const status = currentRes.status || forecastRes.status;
      if (status === 401 || status === 403) {
        console.warn(
          `[OpenWeatherAPI] Auth rejected with ${status}; falling back to mock weather data.`,
        );
        return null;
      }

      throw new Error(`Weather API error: ${status}`);
    }

    const current = await currentRes.json();
    const forecast = await forecastRes.json();

    const forecastItems: WeatherForecastItem[] = forecast.list.map(
      (item: any) => ({
        timestamp: new Date(item.dt * 1000).toISOString(),
        temperature: Math.round(item.main.temp),
        condition: item.weather[0]?.description ?? "unknown",
        precipitation: item.rain?.["3h"] ?? 0,
        windSpeed: Math.round(item.wind.speed * 3.6),
      }),
    );

    return {
      location: { latitude: lat, longitude: lon, name: current.name },
      timestamp: new Date().toISOString(),
      temperature: Math.round(current.main.temp),
      feelsLike: Math.round(current.main.feels_like),
      humidity: current.main.humidity,
      windSpeed: Math.round(current.wind.speed * 3.6),
      windDirection: getWindDirection(current.wind.deg),
      visibility: (current.visibility ?? 10000) / 1000,
      pressure: current.main.pressure,
      condition: current.weather[0]?.description ?? "unknown",
      conditionIcon: current.weather[0]?.icon ?? "01d",
      precipitation: current.rain?.["1h"] ?? 0,
      uvIndex: 0,
      alerts: [],
      forecast: forecastItems,
    };
  } finally {
    clearTimeout(timeout);
  }
}

function getWindDirection(deg: number): string {
  const directions = [
    "N",
    "NNE",
    "NE",
    "ENE",
    "E",
    "ESE",
    "SE",
    "SSE",
    "S",
    "SSW",
    "SW",
    "WSW",
    "W",
    "WNW",
    "NW",
    "NNW",
  ];
  return directions[Math.round(deg / 22.5) % 16];
}

// ─── Mock Data Generators ─────────────────────────────────────────

function generateMockNormal(): WeatherData {
  const now = new Date().toISOString();
  return {
    location: { ...ISLAMABAD_CENTER },
    timestamp: now,
    temperature: 34,
    feelsLike: 37,
    humidity: 55,
    windSpeed: 12,
    windDirection: "SW",
    visibility: 8,
    pressure: 1008,
    condition: "Partly cloudy",
    conditionIcon: "02d",
    precipitation: 0,
    uvIndex: 7,
    alerts: [],
    forecast: [
      {
        timestamp: addHours(now, 1),
        temperature: 35,
        condition: "Partly cloudy",
        precipitation: 0,
        windSpeed: 14,
      },
      {
        timestamp: addHours(now, 2),
        temperature: 36,
        condition: "Sunny",
        precipitation: 0,
        windSpeed: 12,
      },
      {
        timestamp: addHours(now, 3),
        temperature: 35,
        condition: "Partly cloudy",
        precipitation: 0,
        windSpeed: 10,
      },
      {
        timestamp: addHours(now, 4),
        temperature: 33,
        condition: "Cloudy",
        precipitation: 0,
        windSpeed: 8,
      },
      {
        timestamp: addHours(now, 5),
        temperature: 31,
        condition: "Clear sky",
        precipitation: 0,
        windSpeed: 6,
      },
      {
        timestamp: addHours(now, 6),
        temperature: 29,
        condition: "Clear sky",
        precipitation: 0,
        windSpeed: 5,
      },
    ],
  };
}

function generateMockStorm(): WeatherData {
  const now = new Date().toISOString();
  return {
    location: { ...ISLAMABAD_CENTER },
    timestamp: now,
    temperature: 26,
    feelsLike: 28,
    humidity: 92,
    windSpeed: 65,
    windDirection: "NW",
    visibility: 2,
    pressure: 996,
    condition: "Thunderstorm with heavy rain",
    conditionIcon: "11d",
    precipitation: 48,
    uvIndex: 1,
    alerts: [
      {
        id: "alert-storm-001",
        type: "thunderstorm",
        severity: "critical",
        title: "Severe Thunderstorm Warning — Islamabad/Rawalpindi",
        description:
          "PMD has issued a severe thunderstorm warning for Islamabad Capital Territory and Rawalpindi Division. Heavy rain (50-80mm), strong gusty winds (70-90 km/h), and hail expected. Flash flooding likely in low-lying areas including Nullah Leh basin.",
        startTime: now,
        endTime: addHours(now, 6),
        affectedAreas: ["Islamabad", "Rawalpindi", "Margalla Hills", "Taxila"],
      },
      {
        id: "alert-flood-001",
        type: "flood",
        severity: "high",
        title: "Flash Flood Warning — Nullah Leh & Low-lying Areas",
        description:
          "NDMA warns of potential flash flooding along Nullah Leh. Water level rising rapidly. Residents of Arya Mohalla, Dhok Ratta, and areas along nullah banks advised to move to higher ground immediately.",
        startTime: now,
        endTime: addHours(now, 12),
        affectedAreas: [
          "Nullah Leh",
          "Rawalpindi Saddar",
          "Dhok Ratta",
          "Arya Mohalla",
          "Commercial Market",
        ],
      },
    ],
    forecast: [
      {
        timestamp: addHours(now, 1),
        temperature: 25,
        condition: "Heavy thunderstorm",
        precipitation: 55,
        windSpeed: 72,
      },
      {
        timestamp: addHours(now, 2),
        temperature: 24,
        condition: "Heavy rain",
        precipitation: 42,
        windSpeed: 58,
      },
      {
        timestamp: addHours(now, 3),
        temperature: 24,
        condition: "Moderate rain",
        precipitation: 28,
        windSpeed: 45,
      },
      {
        timestamp: addHours(now, 4),
        temperature: 25,
        condition: "Light rain",
        precipitation: 12,
        windSpeed: 32,
      },
      {
        timestamp: addHours(now, 5),
        temperature: 26,
        condition: "Drizzle",
        precipitation: 5,
        windSpeed: 20,
      },
      {
        timestamp: addHours(now, 6),
        temperature: 27,
        condition: "Cloudy",
        precipitation: 1,
        windSpeed: 15,
      },
    ],
  };
}

function generateMockFlood(): WeatherData {
  const now = new Date().toISOString();
  return {
    location: { ...ISLAMABAD_CENTER },
    timestamp: now,
    temperature: 27,
    feelsLike: 31,
    humidity: 95,
    windSpeed: 35,
    windDirection: "SE",
    visibility: 3,
    pressure: 1000,
    condition: "Heavy rain and urban flooding",
    conditionIcon: "09d",
    precipitation: 72,
    uvIndex: 0,
    alerts: [
      {
        id: "alert-flood-002",
        type: "flood",
        severity: "critical",
        title: "Urban Flood Emergency — Islamabad & Rawalpindi",
        description:
          "Continuous heavy rainfall (72mm in last 3 hours) has caused severe urban flooding. Multiple roads submerged in G-10, I-8, and Rawalpindi Saddar. Nullah Leh at danger level. NDMA has declared emergency. All citizens advised to avoid unnecessary travel.",
        startTime: addHours(now, -3),
        endTime: addHours(now, 8),
        affectedAreas: [
          "G-10",
          "I-8",
          "I-9",
          "Rawalpindi Saddar",
          "Nullah Leh",
          "IJP Road",
          "Faizabad",
        ],
      },
      {
        id: "alert-rain-001",
        type: "rain",
        severity: "high",
        title: "Continuous Heavy Rainfall Warning",
        description:
          "PMD forecasts continued heavy rainfall for next 6-8 hours. Cumulative rainfall may exceed 120mm. All low-lying areas at risk of flooding.",
        startTime: now,
        endTime: addHours(now, 8),
        affectedAreas: ["Islamabad", "Rawalpindi", "Taxila", "Wah Cantt"],
      },
    ],
    forecast: [
      {
        timestamp: addHours(now, 1),
        temperature: 26,
        condition: "Heavy rain",
        precipitation: 65,
        windSpeed: 38,
      },
      {
        timestamp: addHours(now, 2),
        temperature: 26,
        condition: "Heavy rain",
        precipitation: 58,
        windSpeed: 35,
      },
      {
        timestamp: addHours(now, 3),
        temperature: 25,
        condition: "Heavy rain",
        precipitation: 45,
        windSpeed: 30,
      },
      {
        timestamp: addHours(now, 4),
        temperature: 25,
        condition: "Moderate rain",
        precipitation: 30,
        windSpeed: 25,
      },
      {
        timestamp: addHours(now, 5),
        temperature: 26,
        condition: "Light rain",
        precipitation: 15,
        windSpeed: 18,
      },
      {
        timestamp: addHours(now, 6),
        temperature: 27,
        condition: "Drizzle",
        precipitation: 5,
        windSpeed: 12,
      },
    ],
  };
}

function generateMockHeatwave(): WeatherData {
  const now = new Date().toISOString();
  return {
    location: { ...ISLAMABAD_CENTER },
    timestamp: now,
    temperature: 47,
    feelsLike: 52,
    humidity: 18,
    windSpeed: 8,
    windDirection: "W",
    visibility: 6,
    pressure: 1004,
    condition: "Extreme heat — clear sky",
    conditionIcon: "01d",
    precipitation: 0,
    uvIndex: 12,
    alerts: [
      {
        id: "alert-heat-001",
        type: "heatwave",
        severity: "critical",
        title: "Extreme Heatwave Alert — Islamabad/Rawalpindi",
        description:
          "Temperature exceeding 47°C with feels-like temperature of 52°C. PMD has issued RED alert for heatstroke risk. UV index at extreme level (12). Outdoor activity strongly discouraged between 10 AM - 5 PM. Heat emergency declared at all government hospitals.",
        startTime: now,
        endTime: addHours(now, 10),
        affectedAreas: [
          "Islamabad",
          "Rawalpindi",
          "Taxila",
          "Attock",
          "Chakwal",
        ],
      },
    ],
    forecast: [
      {
        timestamp: addHours(now, 1),
        temperature: 48,
        condition: "Extreme heat",
        precipitation: 0,
        windSpeed: 7,
      },
      {
        timestamp: addHours(now, 2),
        temperature: 48,
        condition: "Extreme heat",
        precipitation: 0,
        windSpeed: 6,
      },
      {
        timestamp: addHours(now, 3),
        temperature: 47,
        condition: "Extreme heat",
        precipitation: 0,
        windSpeed: 8,
      },
      {
        timestamp: addHours(now, 4),
        temperature: 45,
        condition: "Very hot",
        precipitation: 0,
        windSpeed: 10,
      },
      {
        timestamp: addHours(now, 5),
        temperature: 43,
        condition: "Hot",
        precipitation: 0,
        windSpeed: 12,
      },
      {
        timestamp: addHours(now, 6),
        temperature: 40,
        condition: "Hot",
        precipitation: 0,
        windSpeed: 10,
      },
    ],
  };
}

// ─── Utility ──────────────────────────────────────────────────────

function addHours(isoString: string, hours: number): string {
  const d = new Date(isoString);
  d.setHours(d.getHours() + hours);
  return d.toISOString();
}

// ─── Public API ───────────────────────────────────────────────────

/**
 * Get current weather data — real or mock based on config toggle.
 */
export async function getWeatherData(
  scenario: MockScenario = "normal",
  location?: GeoLocation,
): Promise<WeatherData> {
  if (!USE_MOCK_WEATHER) {
    const lat = location?.latitude ?? ISLAMABAD_CENTER.latitude;
    const lon = location?.longitude ?? ISLAMABAD_CENTER.longitude;
    const realWeather = await fetchRealWeather(lat, lon);
    if (realWeather) {
      return realWeather;
    }
  }

  // Return scenario-specific mock data
  switch (scenario) {
    case "flood":
      return generateMockFlood();
    case "heatwave":
      return generateMockHeatwave();
    case "earthquake":
    case "fire":
    case "accident":
      return generateMockNormal(); // Weather is normal during these
    default:
      return generateMockStorm(); // Default to storm for demo
  }
}

/**
 * Get weather alerts only
 */
export async function getWeatherAlerts(
  scenario: MockScenario = "normal",
): Promise<WeatherAlert[]> {
  const data = await getWeatherData(scenario);
  return data.alerts;
}

/**
 * Check if weather conditions pose a crisis risk
 */
export function assessWeatherRisk(weather: WeatherData): {
  isRisk: boolean;
  riskLevel: string;
  riskType: string;
  description: string;
} {
  if (weather.temperature >= 45) {
    return {
      isRisk: true,
      riskLevel: "critical",
      riskType: "heatwave",
      description: `Extreme temperature of ${weather.temperature}°C (feels like ${weather.feelsLike}°C). Heatstroke risk is very high.`,
    };
  }

  if (weather.precipitation >= 50) {
    return {
      isRisk: true,
      riskLevel: "critical",
      riskType: "flood",
      description: `Heavy precipitation of ${weather.precipitation}mm. Urban flooding likely in low-lying areas.`,
    };
  }

  if (weather.windSpeed >= 60) {
    return {
      isRisk: true,
      riskLevel: "high",
      riskType: "storm",
      description: `Strong winds at ${weather.windSpeed} km/h. Risk of structural damage and fallen trees.`,
    };
  }

  if (weather.precipitation >= 25) {
    return {
      isRisk: true,
      riskLevel: "medium",
      riskType: "rain",
      description: `Moderate to heavy rainfall of ${weather.precipitation}mm. Waterlogging possible.`,
    };
  }

  if (weather.temperature >= 42) {
    return {
      isRisk: true,
      riskLevel: "high",
      riskType: "heatwave",
      description: `High temperature of ${weather.temperature}°C. Heat advisory in effect.`,
    };
  }

  return {
    isRisk: false,
    riskLevel: "low",
    riskType: "none",
    description: "Weather conditions are within normal parameters.",
  };
}
