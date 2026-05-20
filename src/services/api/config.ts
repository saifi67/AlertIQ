/**
 * AlertIQ CIRO — API Configuration
 * Central configuration for all external API keys, endpoints, and mock toggles.
 */

// ─── Gemini AI ────────────────────────────────────────────────────
export const GEMINI_API_KEY = 'AIzaSyCsn9lC_zv2n4qp4c5ijdtXPboqt-CmX_I';
export const GEMINI_MODEL = 'gemini-2.0-flash';

// ─── OpenWeatherMap ───────────────────────────────────────────────
export const OPENWEATHER_API_KEY = 'PLACEHOLDER_OPENWEATHER_KEY';
export const OPENWEATHER_BASE_URL = 'https://api.openweathermap.org/data/2.5';

// ─── Google Maps / Routes ─────────────────────────────────────────
export const GOOGLE_MAPS_API_KEY = 'PLACEHOLDER_GOOGLE_MAPS_KEY';
export const GOOGLE_ROUTES_BASE_URL = 'https://routes.googleapis.com';

// ─── Reddit API ───────────────────────────────────────────────────
export const REDDIT_CLIENT_ID = 'PLACEHOLDER_REDDIT_ID';
export const REDDIT_BASE_URL = 'https://oauth.reddit.com';
export const REDDIT_AUTH_URL = 'https://www.reddit.com/api/v1/access_token';

// ─── Mock Toggles ─────────────────────────────────────────────────
export const USE_MOCK_WEATHER = true;
export const USE_MOCK_TRAFFIC = true;
export const USE_MOCK_SOCIAL = true;
export const USE_MOCK_EMERGENCY = true; // Always true — dispatch is never real

// ─── Map Region Defaults (Islamabad/Rawalpindi) ───────────────────
export const DEFAULT_REGION = {
  latitude: 33.6844,
  longitude: 73.0479,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};

export const ISLAMABAD_CENTER = {
  latitude: 33.6844,
  longitude: 73.0479,
  name: 'Islamabad',
};

// ─── Key Locations ────────────────────────────────────────────────
export const KEY_LOCATIONS = {
  G10: { latitude: 33.6690, longitude: 73.0169, name: 'G-10', sector: 'G-10' },
  G10_Markaz: { latitude: 33.6695, longitude: 73.0162, name: 'G-10 Markaz', sector: 'G-10' },
  F8: { latitude: 33.7010, longitude: 73.0340, name: 'F-8', sector: 'F-8' },
  F8_Markaz: { latitude: 33.7055, longitude: 73.0285, name: 'F-8 Markaz', sector: 'F-8' },
  BlueArea: { latitude: 33.7294, longitude: 73.0931, name: 'Blue Area', sector: 'Blue Area' },
  Saddar: { latitude: 33.5961, longitude: 73.0478, name: 'Saddar', sector: 'Saddar' },
  FaisalMosque: { latitude: 33.7296, longitude: 73.0372, name: 'Faisal Mosque', sector: 'E-7' },
  I8: { latitude: 33.6634, longitude: 73.0785, name: 'I-8', sector: 'I-8' },
  E11: { latitude: 33.6852, longitude: 73.0003, name: 'E-11', sector: 'E-11' },
  PIMs: { latitude: 33.6933, longitude: 73.0502, name: 'PIMS Hospital', sector: 'G-8' },
  IJPRoad: { latitude: 33.6100, longitude: 73.0500, name: 'IJP Road', sector: 'Rawalpindi' },
  FaizabadInterchange: { latitude: 33.6650, longitude: 73.0810, name: 'Faizabad Interchange', sector: 'I-8' },
  ZeroPoint: { latitude: 33.6939, longitude: 73.0567, name: 'Zero Point', sector: 'G-7' },
  RawalDam: { latitude: 33.7100, longitude: 73.1200, name: 'Rawal Dam', sector: 'Margalla' },
  NullahLeh: { latitude: 33.6200, longitude: 73.0600, name: 'Nullah Leh', sector: 'Rawalpindi' },
} as const;

// ─── API Rate Limits ──────────────────────────────────────────────
export const API_RATE_LIMITS = {
  gemini: { requestsPerMinute: 15, tokensPerMinute: 32000 },
  openweather: { requestsPerMinute: 60 },
  reddit: { requestsPerMinute: 30 },
  googleMaps: { requestsPerMinute: 50 },
};

// ─── Timeouts ─────────────────────────────────────────────────────
export const API_TIMEOUTS = {
  default: 15000, // 15 seconds
  gemini: 30000,  // 30 seconds for AI calls
  weather: 10000,
  traffic: 10000,
  social: 10000,
};
