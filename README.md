# 🚨 AlertIQ: Autonomous Crisis Response Orchestrator (CIRO)

> **"Transforming chaos into coordinated action with AI-driven crisis management."**

AlertIQ is a next-generation mobile application designed to revolutionize emergency response and crisis management in Pakistan (and beyond). During critical events like urban flooding, extreme heatwaves, or multi-vehicle accidents, information is scattered, noisy, and overwhelming. AlertIQ solves this by autonomously ingesting real-time community reports, social media signals, and environmental data (weather/traffic) to detect crises, assess severity, and generate actionable emergency response plans—all executed autonomously by a multi-agent AI ecosystem.

---

## ✨ Key Features & "Agency"

AlertIQ isn't just a dashboard; it's an active, thinking orchestrator. Here is what it can do and how it exhibits **Agency**:

*   **Dual-Role Interfaces:** Seamlessly tailored UI for **Citizen Reporters** (submitting local alerts, viewing community feeds) and **Command Operators** (verifying reports, viewing nationwide crisis maps, running simulations).
*   **Autonomous Signal Processing:** The system doesn't wait for human curation. It actively ingests unstructured data from multiple sources, normalizes it, and extracts critical entities (location, crisis type).
*   **Agentic Decision-Making:** Instead of simple rule-based alerts, AI agents cross-correlate reports with real-time weather and geocoding APIs. If multiple signals point to flooding in "G-10 Islamabad" and the Weather API confirms heavy precipitation, the system *autonomously declares* a "Critical" crisis.
*   **Intelligent Action Planning:** Once a crisis is declared, the system automatically drafts an action plan, assigning priorities, dispatching units (e.g., Rescue 1122), and generating localized public alerts in multiple languages (English/Urdu).
*   **Live Simulation Engine:** Operators can run pre-built crisis scenarios (Flood, Heatwave, Accident) that dynamically inject data, fetch live API context, and trigger the entire autonomous pipeline to train and prepare response teams.

---

## 🏗️ System Architecture

```text
+---------------------+       +-----------------------+       +----------------------+
|                     |       |                       |       |                      |
|  Mobile Frontend    | <---> |   Zustand Stores      | <---> |  Agent Orchestrator  |
|  (React Native/Expo)|       | (Auth, Report, Crisis)|       |  (Central Hub)       |
|                     |       |                       |       |                      |
+---------------------+       +-----------------------+       +----------------------+
         ^                                                               |
         |                                                               v
         |                                                 +--------------------------+
         |                                                 | Multi-Agent Pipeline     |
         |                                                 | 1. Signal Ingestion      |
         +-------------------------------------------------| 2. Crisis Detection      |
                                                           | 3. Action Planning       |
                                                           | 4. Corroboration         |
                                                           +--------------------------+
                                                                     |
                                                                     v
                                                          +-----------------------+
                                                          | External APIs         |
                                                          | - Google Maps         |
                                                          | - OpenWeatherMap      |
                                                          | - Firebase (Auth)     |
                                                          | - Gemini API (LLM)    |
                                                          +-----------------------+
```

---

## 🤖 AI Agents & Ecosystem

AlertIQ relies on a swarm of specialized AI agents working in sequence:

1.  **Signal Ingestion Agent:**
    *   *Role:* The ears of the system.
    *   *Function:* Takes raw, noisy, multilingual inputs (e.g., Roman Urdu social posts) and normalizes them. Extracts key entities like `location`, `crisis_type`, and `sentiment`.
2.  **Crisis Detection Agent (The Brain):**
    *   *Role:* Pattern recognition and corroboration.
    *   *Function:* Clusters normalized signals geographically. It checks external APIs (like Weather) to validate the signals. If confidence thresholds are met, it autonomously escalates the cluster into a formal `CrisisEvent` and assigns a severity level (Critical, High, Medium, Low).
3.  **Action Planning Agent:**
    *   *Role:* Logistics and response.
    *   *Function:* Takes a declared crisis and formulates a response strategy. It assigns priorities, optimizes routes for dispatch, allocates resources (e.g., ambulances, fire trucks), and drafts public warning messages.
4.  **Corroboration & Verification Agent:**
    *   *Role:* Truth-seeking.
    *   *Function:* Analyzes incoming citizen reports against known ground truths and other community signals to flag potential fake news or panic-inducing misinformation.

---

## 🚀 Antigravity Integration & "Vibe Coding" Workflow

This project was built using a rapid **"vibe coding"** methodology, massively accelerated by the **Antigravity** framework. 

*   **Implementation Planning:** Antigravity was used to automatically generate detailed architectural blueprints and markdown implementation plans before writing a single line of code.
*   **Rapid UI Generation:** We described the desired aesthetics (e.g., "modern, glassmorphism, professional operator dashboard") and Antigravity instantly scaffolded React Native components, complete with dynamic animations and cohesive styling.
*   **Complex Logic & Tracing:** The multi-agent pipeline is intricate. Antigravity helped map out the data structures (`types.ts`) and generated the `AgentTrace` UI, allowing us to visualize the exact thought process, token usage, and step-by-step reasoning of every AI agent in real-time.
*   **Task Management:** We utilized Antigravity's task tracking (`task.md`) and walkthrough generation to keep the development lifecycle organized, ensuring all edge cases (like handling API rate limits and zero-Gemini simulation fallbacks) were addressed flawlessly.

---

## 🛠️ Tech Stack & Setup Instructions

### Core Tech Stack
*   **Frontend:** React Native, Expo, Expo Router
*   **State Management:** Zustand
*   **Styling:** Custom Vanilla CSS-in-JS (StyleSheet) with Modern UI principles
*   **Maps:** `react-native-maps`
*   **AI / Backend Logic:** TypeScript-based Agent classes, Google Gemini API
*   **APIs:** Google Maps (Geocoding), OpenWeatherMap, Firebase

### Running the Project Locally

1. **Clone the Repository:**
   ```bash
   git clone <repository-url>
   cd AlertIQ
   ```

2. **Install Dependencies:**
   ```bash
   npm install
   ```

3. **Environment Variables:**
   Create a `.env` file in the root directory and add your keys:
   ```env
   EXPO_PUBLIC_GEMINI_API_KEY=your_gemini_key
   EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_key
   EXPO_PUBLIC_OPENWEATHER_API_KEY=your_openweather_key
   ```

4. **Start the Development Server:**
   ```bash
   npx expo start
   ```
   *Press `a` to open in Android emulator, `i` for iOS simulator, or scan the QR code with the Expo Go app on your physical device.*

### Operator Access Credentials
To access the CIRO Command Center, navigate to Settings -> Switch to Operator Mode:
*   **Email:** `operator@alertiq.pk`
*   **Password:** `AlertIQ2024!`

---

## 🔌 API References

| API Service | Endpoint / Function | Usage in AlertIQ |
| :--- | :--- | :--- |
| **OpenWeatherMap** | `/data/2.5/weather`, `/forecast` | Fetches real-time environmental data to corroborate flood or heatwave reports autonomously. |
| **Google Maps Geocoding** | `/maps/api/geocode/json` | Converts unstructured location strings (e.g., "G-10 Markaz") into precise Latitude/Longitude coordinates for the map. |
| **Firebase Auth (Mocked/Real)** | Custom Store | Handles user profiles, distinguishing between standard Citizens and Command Operators. |
| **Google Gemini (LLM)** | `gemini-1.5-flash` | The core intelligence driving the agents (normalization, translation, severity assessment, action planning). *Note: Simulation mode uses static fallbacks to preserve API quotas.* |
