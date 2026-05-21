import { create } from "zustand";

export interface ReportTicket {
  id: string;
  description: string;
  category: string;
  severity: string;
  location: string;
  coordinates: { latitude: number; longitude: number } | null;
  pipelineId?: string;
  verificationStage?:
    | "submitted"
    | "classifying"
    | "geocoding"
    | "weather"
    | "traffic"
    | "signal"
    | "deciding"
    | "corroborated"
    | "partial"
    | "unverified"
    | "error";
  evidence?: string[];
  status: "verifying" | "corroborated" | "partial" | "unverified";
  confidence?: number;
  reasoning?: string;
  timestamp: number;
  updatedAt?: number;
  imageUri?: string;
  isMocked?: boolean; // true for simulation-generated reports
  // Author info from Firebase
  authorId?: string;
  authorName?: string;
  authorEmail?: string;
  // Operator authentication
  operatorAuthenticated?: boolean;
  operatorId?: string;
  operatorNote?: string;
  votes?: {
    upvotes: number;
    downvotes: number;
    unsure: number;
    userVotes: Record<string, "up" | "down" | "unsure">;
  };
}

interface ReportState {
  reports: ReportTicket[];
  addReport: (report: ReportTicket) => void;
  updateReport: (id: string, updates: Partial<ReportTicket>) => void;
  authenticateReport: (
    id: string,
    operatorId: string,
    operatorNote?: string,
  ) => void;
  voteReport: (
    id: string,
    userId: string,
    vote: "up" | "down" | "unsure",
  ) => void;
  clearReports: () => void;
}

export const useReportStore = create<ReportState>((set) => ({
  reports: [],

  addReport: (report) =>
    set((state) => ({ reports: [report, ...state.reports] })),

  updateReport: (id, updates) =>
    set((state) => ({
      reports: state.reports.map((r) =>
        r.id === id ? { ...r, ...updates, updatedAt: Date.now() } : r,
      ),
    })),

  authenticateReport: (id, operatorId, operatorNote) =>
    set((state) => ({
      reports: state.reports.map((r) =>
        r.id === id
          ? {
              ...r,
              status: "corroborated",
              verificationStage: "corroborated",
              operatorAuthenticated: true,
              operatorId,
              operatorNote: operatorNote || "Manually verified by operator",
              updatedAt: Date.now(),
            }
          : r,
      ),
    })),

  voteReport: (id, userId, vote) =>
    set((state) => ({
      reports: state.reports.map((r) => {
        if (r.id !== id) return r;
        const votes = r.votes || {
          upvotes: 0,
          downvotes: 0,
          unsure: 0,
          userVotes: {},
        };
        const prevVote = votes.userVotes[userId];
        const newVotes = { ...votes, userVotes: { ...votes.userVotes } };

        // Remove old vote
        if (prevVote === "up") newVotes.upvotes = Math.max(0, newVotes.upvotes - 1);
        if (prevVote === "down") newVotes.downvotes = Math.max(0, newVotes.downvotes - 1);
        if (prevVote === "unsure") newVotes.unsure = Math.max(0, newVotes.unsure - 1);

        // Toggle: clicking same vote removes it
        if (prevVote === vote) {
          delete newVotes.userVotes[userId];
        } else {
          // Apply new vote
          if (vote === "up") newVotes.upvotes += 1;
          if (vote === "down") newVotes.downvotes += 1;
          if (vote === "unsure") newVotes.unsure += 1;
          newVotes.userVotes[userId] = vote;
        }

        return { ...r, votes: newVotes };
      }),
    })),

  clearReports: () => set({ reports: [] }),
}));
