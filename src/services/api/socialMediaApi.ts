/**
 * AlertIQ CIRO — Social Media API Service
 * Reddit API integration with rich Pakistan-specific mock social posts
 * in English and Roman Urdu.
 */

import type { MockScenario, SocialMediaPost } from "@/services/agents/types";
import {
  API_TIMEOUTS,
  REDDIT_AUTH_URL,
  REDDIT_BASE_URL,
  USE_MOCK_SOCIAL,
  redditConfig,
} from "./config";

// ─── Reddit OAuth Token Cache ─────────────────────────────────────
let redditAccessToken: string | null = null;
let redditTokenExpiry = 0;

async function getRedditToken(): Promise<string> {
  if (redditAccessToken && Date.now() < redditTokenExpiry) {
    return redditAccessToken;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUTS.social);

  try {
    // Manually encode base64 to avoid 'btoa' ReferenceError in React Native/Hermes
    const credentials = `${redditConfig.clientId}:${redditConfig.clientSecret}`;
    const chars =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
    let str = credentials;
    let basicAuth = "";
    for (let i = 0; i < str.length; i += 3) {
      let c1 = str.charCodeAt(i),
        c2 = str.charCodeAt(i + 1),
        c3 = str.charCodeAt(i + 2);
      let byte1 = c1 >> 2,
        byte2 = ((c1 & 3) << 4) | (c2 >> 4),
        byte3 = ((c2 & 15) << 2) | (c3 >> 6),
        byte4 = c3 & 63;
      if (isNaN(c2)) byte3 = byte4 = 64;
      else if (isNaN(c3)) byte4 = 64;
      basicAuth +=
        chars.charAt(byte1) +
        chars.charAt(byte2) +
        chars.charAt(byte3) +
        chars.charAt(byte4);
    }

    const response = await fetch(REDDIT_AUTH_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${basicAuth}`,
        "User-Agent": redditConfig.userAgent,
      },
      body: `grant_type=password&username=${encodeURIComponent(redditConfig.username)}&password=${encodeURIComponent(redditConfig.password)}`,
      signal: controller.signal,
    });

    if (!response.ok) throw new Error(`Reddit auth error: ${response.status}`);

    const data = await response.json();
    redditAccessToken = data.access_token;
    redditTokenExpiry = Date.now() + data.expires_in * 1000 - 60000;
    return redditAccessToken!;
  } finally {
    clearTimeout(timeout);
  }
}

// ─── Real Reddit API ──────────────────────────────────────────────

async function fetchRedditPosts(query: string): Promise<SocialMediaPost[]> {
  const token = await getRedditToken();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUTS.social);

  try {
    const response = await fetch(
      `${REDDIT_BASE_URL}/search?q=${encodeURIComponent(query)}&sort=new&limit=20&restrict_sr=false`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "User-Agent": redditConfig.userAgent,
        },
        signal: controller.signal,
      },
    );

    if (!response.ok) throw new Error(`Reddit API error: ${response.status}`);

    const data = await response.json();
    return (data.data?.children ?? []).map((child: any, idx: number) => {
      const post = child.data;
      return {
        id: post.id ?? `reddit-${idx}`,
        platform: "reddit" as const,
        author: post.author ?? "anonymous",
        authorHandle: `u/${post.author ?? "anonymous"}`,
        content: post.title + (post.selftext ? `\n${post.selftext}` : ""),
        language: "en" as const,
        timestamp: new Date(
          (post.created_utc ?? Date.now() / 1000) * 1000,
        ).toISOString(),
        likes: post.ups ?? 0,
        shares: 0,
        comments: post.num_comments ?? 0,
        hashtags: [],
        sentiment: "neutral" as const,
        crisisRelevance: 0.5,
        verified: false,
      };
    });
  } finally {
    clearTimeout(timeout);
  }
}

// ─── Mock Social Media Posts ──────────────────────────────────────

function generateFloodPosts(): SocialMediaPost[] {
  const now = new Date();
  const minutesAgo = (m: number) =>
    new Date(now.getTime() - m * 60000).toISOString();

  return [
    {
      id: "smp-flood-001",
      platform: "twitter",
      author: "Ali Hassan",
      authorHandle: "@ali_isb_92",
      content:
        "G-10 mein pani bhar gaya hai, gaariyan phans gayi hain 😰 Rescue 1122 ko call karo koi! #IslamabadFloods #G10",
      language: "roman_urdu",
      timestamp: minutesAgo(5),
      location: { latitude: 33.669, longitude: 73.0169, name: "G-10 Markaz" },
      locationMention: "G-10 Markaz",
      likes: 234,
      shares: 156,
      comments: 45,
      hashtags: ["IslamabadFloods", "G10", "Rescue1122"],
      sentiment: "urgent",
      crisisRelevance: 0.95,
      verified: false,
    },
    {
      id: "smp-flood-002",
      platform: "twitter",
      author: "Islamabad Updates",
      authorHandle: "@isb_updates",
      content:
        "⚠️ BREAKING: Nullah Leh has overflowed near Pirwadhai, Rawalpindi. Water entering houses in low-lying areas. Army called in for rescue operations. Avoid all travel on IJP Road.\n\nMultiple families stranded. #NullahLeh #Rawalpindi #FloodAlert",
      language: "en",
      timestamp: minutesAgo(12),
      location: {
        latitude: 33.61,
        longitude: 73.05,
        name: "Nullah Leh, Rawalpindi",
      },
      locationMention: "Nullah Leh, Pirwadhai",
      likes: 1823,
      shares: 2104,
      comments: 342,
      hashtags: ["NullahLeh", "Rawalpindi", "FloodAlert"],
      sentiment: "urgent",
      crisisRelevance: 0.98,
      verified: true,
    },
    {
      id: "smp-flood-003",
      platform: "reddit",
      author: "pkweatherwatch",
      authorHandle: "u/pkweatherwatch",
      content:
        "I-8 underpass completely doob gaya hai, 4-5 cars stuck inside. Fire brigade trying to pump water out but rain not stopping. Yaar koi IJP Road se mat jaana bilkul. Complete disaster. MET department ka kya faida jab warning hi nahi dete time pe.",
      language: "mixed",
      timestamp: minutesAgo(18),
      location: {
        latitude: 33.6634,
        longitude: 73.0785,
        name: "I-8 Underpass",
      },
      locationMention: "I-8 Underpass",
      likes: 89,
      shares: 34,
      comments: 67,
      hashtags: ["islamabad", "flooding"],
      sentiment: "negative",
      crisisRelevance: 0.92,
      verified: false,
    },
    {
      id: "smp-flood-004",
      platform: "twitter",
      author: "Fatima Zahra",
      authorHandle: "@fatima_z_isb",
      content:
        "Saddar Rawalpindi ka haal dekho. Bank Road pe paani itna hai ke dukaan wale saman utha rahe hain. Baarish ruk ne ka naam nahi le rahi. Ya Allah reham farma 🤲 #SaddarFlooding",
      language: "roman_urdu",
      timestamp: minutesAgo(25),
      location: {
        latitude: 33.5961,
        longitude: 73.0478,
        name: "Saddar, Rawalpindi",
      },
      locationMention: "Saddar, Bank Road",
      likes: 412,
      shares: 267,
      comments: 89,
      hashtags: ["SaddarFlooding", "Rawalpindi"],
      sentiment: "urgent",
      crisisRelevance: 0.9,
      verified: false,
    },
    {
      id: "smp-flood-005",
      platform: "local_news",
      author: "Dawn News",
      authorHandle: "@dawn_news",
      content:
        "NDMA issues red alert for Islamabad, Rawalpindi as continuous rainfall causes urban flooding. Over 200mm rain recorded in last 6 hours. Commissioner Rawalpindi declares emergency. Schools closed for tomorrow. PIMS and Holy Family hospitals on high alert.",
      language: "en",
      timestamp: minutesAgo(8),
      likes: 3421,
      shares: 4512,
      comments: 567,
      hashtags: ["NDMA", "IslamabadRain", "Emergency"],
      sentiment: "urgent",
      crisisRelevance: 0.99,
      verified: true,
    },
    {
      id: "smp-flood-006",
      platform: "twitter",
      author: "Ahmad Raza",
      authorHandle: "@ahmadraza_rwp",
      content:
        "Bhai sahab Zero Point pe traffic ka haal mat pucho. Signal nahi chal rahe, wardens bhi nazar nahi aa rahe. Sab pagal ho gaye hain. 2 ghante se phansi hui hai gaari. #ZeroPoint #TrafficJam",
      language: "roman_urdu",
      timestamp: minutesAgo(15),
      location: { latitude: 33.6939, longitude: 73.0567, name: "Zero Point" },
      locationMention: "Zero Point",
      likes: 178,
      shares: 92,
      comments: 56,
      hashtags: ["ZeroPoint", "TrafficJam"],
      sentiment: "negative",
      crisisRelevance: 0.75,
      verified: false,
    },
    {
      id: "smp-flood-007",
      platform: "whatsapp",
      author: "Unknown",
      authorHandle: "WhatsApp Forward",
      content:
        "⚠️ URGENT: Faizabad se aage mat jaana, pura raasta band hai. Nullah overflow kar gaya. Bahut khatarnaak situation hai. Is message ko forward karo apne groups mein. Allah hafiz.",
      language: "roman_urdu",
      timestamp: minutesAgo(20),
      locationMention: "Faizabad",
      likes: 0,
      shares: 1250,
      comments: 0,
      hashtags: [],
      sentiment: "urgent",
      crisisRelevance: 0.85,
      verified: false,
    },
    {
      id: "smp-flood-008",
      platform: "twitter",
      author: "Rescue 1122 ICT",
      authorHandle: "@rescue1122_ict",
      content:
        "Rescue 1122 teams deployed at G-10, I-8, and Faizabad for flood rescue operations. 15 families rescued so far from G-10/3. 8 vehicles towed from I-8 underpass. Emergency helpline 1122 receiving high volume of calls. Stay safe Islamabad. 🚒",
      language: "en",
      timestamp: minutesAgo(3),
      likes: 2341,
      shares: 1876,
      comments: 234,
      hashtags: ["Rescue1122", "IslamabadFloods", "FloodRescue"],
      sentiment: "neutral",
      crisisRelevance: 0.97,
      verified: true,
    },
  ];
}

function generateHeatwavePosts(): SocialMediaPost[] {
  const now = new Date();
  const minutesAgo = (m: number) =>
    new Date(now.getTime() - m * 60000).toISOString();

  return [
    {
      id: "smp-heat-001",
      platform: "twitter",
      author: "Usman Khan",
      authorHandle: "@usman_isb",
      content:
        "Yaar 47°C hogaya Islamabad mein! Bahar nikalna mushkil hai. Blue Area mein ek labourer behosh ho gaya garmi se. Ambulance aai thi. Yeh garmi insaan ki nahi hai 🥵 #Heatwave #Islamabad",
      language: "roman_urdu",
      timestamp: minutesAgo(10),
      locationMention: "Blue Area",
      likes: 567,
      shares: 234,
      comments: 123,
      hashtags: ["Heatwave", "Islamabad"],
      sentiment: "negative",
      crisisRelevance: 0.88,
      verified: false,
    },
    {
      id: "smp-heat-002",
      platform: "local_news",
      author: "Geo News",
      authorHandle: "@geo_news",
      content:
        "BREAKING: 12 heatstroke cases reported at PIMS and Polyclinic hospitals in last 4 hours. Met Office records 47.2°C in Islamabad - highest in 15 years. PDMA Punjab issues red alert. Outdoor construction work suspended by CDA order.",
      language: "en",
      timestamp: minutesAgo(15),
      likes: 4523,
      shares: 3211,
      comments: 678,
      hashtags: ["HeatwaveAlert", "PDMA", "Islamabad"],
      sentiment: "urgent",
      crisisRelevance: 0.95,
      verified: true,
    },
    {
      id: "smp-heat-003",
      platform: "twitter",
      author: "Ayesha Malik",
      authorHandle: "@ayesha_m_03",
      content:
        "F-8 Markaz mein bijli chali gayi 3 ghante se. AC nahi chal raha, bachon ka bura haal hai. IESCO ki helpline bhi nahi lag rahi. Kab tak yeh loadshedding?? #Loadshedding #F8 #Heatwave",
      language: "roman_urdu",
      timestamp: minutesAgo(22),
      locationMention: "F-8 Markaz",
      likes: 312,
      shares: 189,
      comments: 98,
      hashtags: ["Loadshedding", "F8", "Heatwave"],
      sentiment: "negative",
      crisisRelevance: 0.82,
      verified: false,
    },
    {
      id: "smp-heat-004",
      platform: "reddit",
      author: "islamabadi_coder",
      authorHandle: "u/islamabadi_coder",
      content:
        "The heat is unreal today. My car dashboard showed 49°C at 2pm in I-8 parking lot. Road surface was literally soft. Saw a guy selling water bottles for Rs 100 each at Faizabad. Stay hydrated everyone.",
      language: "en",
      timestamp: minutesAgo(30),
      locationMention: "I-8, Faizabad",
      likes: 156,
      shares: 23,
      comments: 89,
      hashtags: [],
      sentiment: "negative",
      crisisRelevance: 0.78,
      verified: false,
    },
    {
      id: "smp-heat-005",
      platform: "twitter",
      author: "CDA Islamabad",
      authorHandle: "@CDaislamabad",
      content:
        "CDA has set up 15 heat relief camps across Islamabad including G-10, F-8, Blue Area, I-8, and E-11. Free water and ORS available. Citizens advised to avoid outdoor activities between 11 AM - 4 PM. #HeatRelief #CDA",
      language: "en",
      timestamp: minutesAgo(45),
      likes: 1234,
      shares: 890,
      comments: 156,
      hashtags: ["HeatRelief", "CDA"],
      sentiment: "positive",
      crisisRelevance: 0.85,
      verified: true,
    },
  ];
}

function generateNormalPosts(): SocialMediaPost[] {
  const now = new Date();
  const minutesAgo = (m: number) =>
    new Date(now.getTime() - m * 60000).toISOString();

  return [
    {
      id: "smp-norm-001",
      platform: "twitter",
      author: "Traffic ICT",
      authorHandle: "@trafficICT",
      content:
        "Moderate traffic on 7th Avenue due to CDA road work near G-7. One lane closed. Expect 10-15 min delay. Use Margalla Road as alternate. #IslamabadTraffic",
      language: "en",
      timestamp: minutesAgo(30),
      likes: 45,
      shares: 23,
      comments: 12,
      hashtags: ["IslamabadTraffic"],
      sentiment: "neutral",
      crisisRelevance: 0.35,
      verified: true,
    },
    {
      id: "smp-norm-002",
      platform: "reddit",
      author: "isb_commuter",
      authorHandle: "u/isb_commuter",
      content:
        "Aaj Faizabad pe normal traffic hai surprisingly. Usually itne time pe jam hota hai. Chalo kuch toh acha hua aaj.",
      language: "roman_urdu",
      timestamp: minutesAgo(60),
      locationMention: "Faizabad",
      likes: 12,
      shares: 2,
      comments: 5,
      hashtags: [],
      sentiment: "positive",
      crisisRelevance: 0.15,
      verified: false,
    },
    {
      id: "smp-norm-003",
      platform: "local_news",
      author: "The News",
      authorHandle: "@taborakzai",
      content:
        "PMD forecasts scattered rain in Islamabad-Rawalpindi over next 48 hours. Temperature expected to remain between 32-36°C. No severe weather warnings issued.",
      language: "en",
      timestamp: minutesAgo(120),
      likes: 89,
      shares: 34,
      comments: 15,
      hashtags: ["IslamabadWeather", "PMD"],
      sentiment: "neutral",
      crisisRelevance: 0.25,
      verified: true,
    },
  ];
}

function generateAccidentPosts(): SocialMediaPost[] {
  const now = new Date();
  const minutesAgo = (m: number) =>
    new Date(now.getTime() - m * 60000).toISOString();

  return [
    {
      id: "smp-acc-001",
      platform: "twitter",
      author: "Rawalpindi Alert",
      authorHandle: "@rwp_alert",
      content:
        "🚨 Bari accident Faizabad pe! Bus aur 2 gaariyan takra gayi. Bohat se log zakhmi hain. Rescue 1122 aa gaya hai. Rawalpindi side jaane wale bilkul Faizabad se mat jaana! #FaizabadAccident",
      language: "roman_urdu",
      timestamp: minutesAgo(8),
      location: {
        latitude: 33.665,
        longitude: 73.081,
        name: "Faizabad Interchange",
      },
      locationMention: "Faizabad Interchange",
      likes: 654,
      shares: 432,
      comments: 178,
      hashtags: ["FaizabadAccident", "Rescue1122"],
      sentiment: "urgent",
      crisisRelevance: 0.93,
      verified: false,
    },
    {
      id: "smp-acc-002",
      platform: "twitter",
      author: "ICT Police",
      authorHandle: "@ict_police",
      content:
        "Major accident at Faizabad Interchange. 8 injured, 3 in critical condition shifted to PIMS. Traffic diverted to IJP Road and 9th Avenue. Citizens urged to avoid the area. Investigation underway.",
      language: "en",
      timestamp: minutesAgo(5),
      location: {
        latitude: 33.665,
        longitude: 73.081,
        name: "Faizabad Interchange",
      },
      likes: 1234,
      shares: 987,
      comments: 234,
      hashtags: ["FaizabadAccident", "TrafficUpdate"],
      sentiment: "urgent",
      crisisRelevance: 0.96,
      verified: true,
    },
    {
      id: "smp-acc-003",
      platform: "facebook",
      author: "Zain ul Abideen",
      authorHandle: "Zain Abideen",
      content:
        "Main khud Faizabad pe tha jab accident hua. Bus ka brake fail hogaya tha. Bohat scary scene tha. Blood bahut tha road pe. Please dua karo sab ke liye 🤲 #Faizabad",
      language: "roman_urdu",
      timestamp: minutesAgo(12),
      locationMention: "Faizabad",
      likes: 234,
      shares: 156,
      comments: 89,
      hashtags: ["Faizabad"],
      sentiment: "urgent",
      crisisRelevance: 0.88,
      verified: false,
    },
    {
      id: "smp-acc-004",
      platform: "twitter",
      author: "PIMS Islamabad",
      authorHandle: "@paborakims_isb",
      content:
        "PIMS Emergency has received 8 patients from Faizabad accident. 3 patients in ICU with critical injuries. Blood donations needed urgently — Type B+ and O-. Please visit PIMS Blood Bank.",
      language: "en",
      timestamp: minutesAgo(3),
      likes: 2345,
      shares: 3210,
      comments: 456,
      hashtags: ["PIMS", "BloodDonation", "FaizabadAccident"],
      sentiment: "urgent",
      crisisRelevance: 0.94,
      verified: true,
    },
  ];
}

// ─── Scenario Router ──────────────────────────────────────────────

const scenarioPostGenerators: Record<string, () => SocialMediaPost[]> = {
  flood: generateFloodPosts,
  heatwave: generateHeatwavePosts,
  accident: generateAccidentPosts,
  normal: generateNormalPosts,
  fire: generateNormalPosts,
  earthquake: generateNormalPosts,
  protest: generateNormalPosts,
};

// ─── Public API ───────────────────────────────────────────────────

/**
 * Get social media posts — real (Reddit) or mock based on config.
 */
export async function getSocialMediaPosts(
  scenario: MockScenario = "flood",
  searchQuery?: string,
): Promise<SocialMediaPost[]> {
  if (!USE_MOCK_SOCIAL && redditConfig.clientId !== "PLACEHOLDER_REDDIT_ID") {
    const query = searchQuery ?? "islamabad crisis emergency";
    return fetchRedditPosts(query);
  }

  const generator = scenarioPostGenerators[scenario] ?? generateNormalPosts;
  return generator();
}

/**
 * Get posts filtered by relevance threshold
 */
export async function getRelevantPosts(
  scenario: MockScenario = "flood",
  relevanceThreshold = 0.6,
): Promise<SocialMediaPost[]> {
  const posts = await getSocialMediaPosts(scenario);
  return posts.filter((p) => p.crisisRelevance >= relevanceThreshold);
}

/**
 * Convert social media posts to raw signals for the ingestion agent
 */
export function postsToRawSignals(posts: SocialMediaPost[]) {
  return posts.map((post) => ({
    id: `sig-${post.id}`,
    source: "social_media" as const,
    content: post.content,
    timestamp: post.timestamp,
    metadata: {
      platform: post.platform,
      author: post.authorHandle,
      engagement: post.likes + post.shares + post.comments,
      verified: post.verified,
    },
    location: post.location,
  }));
}
