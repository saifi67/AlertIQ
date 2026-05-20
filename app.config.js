import fs from "fs";
import path from "path";

function readDotEnvFallback() {
  const envPath = path.join(process.cwd(), ".env");

  if (!fs.existsSync(envPath)) {
    return {};
  }

  const fileContents = fs.readFileSync(envPath, "utf8");
  return fileContents.split(/\r?\n/).reduce((accumulator, line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      return accumulator;
    }

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) {
      return accumulator;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed
      .slice(separatorIndex + 1)
      .trim()
      .replace(/^['"]|['"]$/g, "");
    accumulator[key] = value;
    return accumulator;
  }, {});
}

const fileEnv = readDotEnvFallback();

const env = {
  EXPO_PUBLIC_GEMINI_API_KEY:
    process.env.EXPO_PUBLIC_GEMINI_API_KEY ??
    fileEnv.EXPO_PUBLIC_GEMINI_API_KEY ??
    "",
  EXPO_PUBLIC_OPENWEATHER_API_KEY:
    process.env.EXPO_PUBLIC_OPENWEATHER_API_KEY ??
    fileEnv.EXPO_PUBLIC_OPENWEATHER_API_KEY ??
    "",
  EXPO_PUBLIC_GOOGLE_MAPS_API_KEY:
    process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ??
    fileEnv.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ??
    "",
  EXPO_PUBLIC_REDDIT_CLIENT_ID:
    process.env.EXPO_PUBLIC_REDDIT_CLIENT_ID ??
    fileEnv.EXPO_PUBLIC_REDDIT_CLIENT_ID ??
    "",
  EXPO_PUBLIC_REDDIT_CLIENT_SECRET:
    process.env.EXPO_PUBLIC_REDDIT_CLIENT_SECRET ??
    fileEnv.EXPO_PUBLIC_REDDIT_CLIENT_SECRET ??
    "",
  EXPO_PUBLIC_REDDIT_USERNAME:
    process.env.EXPO_PUBLIC_REDDIT_USERNAME ??
    fileEnv.EXPO_PUBLIC_REDDIT_USERNAME ??
    "",
  EXPO_PUBLIC_REDDIT_PASSWORD:
    process.env.EXPO_PUBLIC_REDDIT_PASSWORD ??
    fileEnv.EXPO_PUBLIC_REDDIT_PASSWORD ??
    "",
};

export default ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    config: {
      ...config.android?.config,
      googleMaps: {
        apiKey: env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
      },
    },
  },
  plugins: config.plugins.map((plugin) => {
    if (Array.isArray(plugin) && plugin[0] === "react-native-maps") {
      return [
        "react-native-maps",
        {
          androidGoogleMapsApiKey: env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
        },
      ];
    }
    return plugin;
  }),
  extra: {
    ...config.extra,
    env,
  },
});
