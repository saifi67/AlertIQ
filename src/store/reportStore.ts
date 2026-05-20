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
}

interface ReportState {
  reports: ReportTicket[];
  addReport: (report: ReportTicket) => void;
  updateReport: (id: string, updates: Partial<ReportTicket>) => void;
  clearReports: () => void;
}

export const useReportStore = create<ReportState>((set) => ({
  reports: [],
  addReport: (report) =>
    set((state) => ({ reports: [report, ...state.reports] })),
  updateReport: (id, updates) =>
    set((state) => ({
      reports: state.reports.map((r) =>
        r.id === id ? { ...r, ...updates } : r,
      ),
    })),
  clearReports: () => set({ reports: [] }),
}));
