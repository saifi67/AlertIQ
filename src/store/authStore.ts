/**
 * AlertIQ CIRO — Auth State Store (Zustand)
 * Manages Firebase user authentication state.
 */

import { create } from 'zustand';
import type { User } from 'firebase/auth';
import type { AlertIQUser } from '@/services/agents/types';

interface AuthState {
  // ─── State ────────────────────────────────────────────────
  user: User | null;
  profile: AlertIQUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // ─── Actions ──────────────────────────────────────────────
  setUser: (user: User | null) => void;
  setProfile: (profile: AlertIQUser | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  // ─── Initial State ──────────────────────────────────────────
  user: null,
  profile: null,
  isAuthenticated: false,
  isLoading: true, // Start loading until auth state resolves
  error: null,

  // ─── Actions ────────────────────────────────────────────────

  setUser: (user) =>
    set({
      user,
      isAuthenticated: user !== null,
      isLoading: false,
      error: null,
    }),

  setProfile: (profile) =>
    set({ profile }),

  setLoading: (loading) =>
    set({ isLoading: loading }),

  setError: (error) =>
    set({ error, isLoading: false }),

  logout: () =>
    set({
      user: null,
      profile: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
    }),
}));
