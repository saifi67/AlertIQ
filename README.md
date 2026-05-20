# AlertIQ - Crisis Intelligence & Response Orchestrator (CIRO)

AlertIQ is an advanced AI-powered platform designed to detect, analyze, and coordinate responses to urban crises in real-time. Built specifically for metropolitans like Islamabad/Rawalpindi, it leverages a swarm of specialized AI agents powered by Gemini 3.5 Flash to process signals from multiple sources and orchestrate emergency responses.

## 🚀 Key Features

*   **Multi-Agent Pipeline**: 
    *   **Ingestion Agent**: Normalizes raw signals from social media, weather, and traffic APIs (supports English and Roman Urdu).
    *   **Detection Agent**: Correlates signals to detect crises with confidence scoring.
    *   **Planning Agent**: Generates actionable response plans (traffic rerouting, dispatch, public alerts).
    *   **Simulation Agent**: Pre-computes the effectiveness of actions and generates before/after metrics.
*   **Modern UI**: Dark-first, premium interface built with Expo Router, React Native Reanimated v4, and a custom design system.
*   **Real-time Visualization**: Interactive maps showing crisis locations, severity, and dynamic traffic rerouting.
*   **Zustand State Management**: Fully decoupled state for UI components and background agent execution.

## 🛠 Tech Stack

*   **Framework**: Expo SDK 55 (React Native)
*   **Routing**: Expo Router (File-based)
*   **AI Engine**: Google Gen AI SDK (`@google/genai`) using `gemini-3.5-flash`
*   **State Management**: Zustand
*   **Animations**: React Native Reanimated v4
*   **Maps**: React Native Maps
*   **Styling**: Custom Design System (no Tailwind dependencies)

## 🏃‍♂️ Getting Started

### Prerequisites
*   Node.js 18+
*   Expo CLI

### Installation

1.  Clone the repository and install dependencies:
    ```bash
    npm install
    ```

2.  Configure API Keys:
    Open `src/services/api/config.ts` and ensure your `GEMINI_API_KEY` is set correctly. The app is pre-configured to use mock data for Weather, Traffic, and Social Media if real keys are not provided.

3.  Start the development server:
    ```bash
    npx expo start -c
    ```

4.  Testing the App:
    *   Press `a` to open in Android Emulator
    *   Press `i` to open in iOS Simulator (macOS only)
    *   Press `w` to open in Web Browser
    *   Use **Expo Go** on your physical device to scan the QR code.

## 🧠 AI Agent Architecture

The app uses a 5-agent architecture that passes state through a centralized `AgentOrchestrator`:
1.  **Mock Data Generator**: Produces localized signals (e.g., "G-10 mein pani bhar gaya hai").
2.  **Signal Ingestion**: Normalizes unstructured text into structured JSON.
3.  **Crisis Detection**: Correlates structured signals to identify critical events (e.g., Urban Flooding).
4.  **Action Planning**: Recommends resource allocation and public alerts based on the crisis.
5.  **Simulation**: Estimates casualties averted, traffic delay reduced, and overall effectiveness.

## 🎨 Design System

The app employs a dark-mode first design with specific severity colors:
*   **Critical**: Red (`#EF4444`)
*   **High**: Orange (`#F97316`)
*   **Medium**: Yellow (`#F59E0B`)
*   **Low**: Green (`#10B981`)
*   **Info**: Cyan (`#06B6D4`)

All UI primitives (`GlassCard`, `MetricCard`, `TimelineView`, `PulseIndicator`) are located in `src/components/ui`.
