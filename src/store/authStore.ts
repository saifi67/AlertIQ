/**
 * AlertIQ CIRO — Auth State Store (Zustand)
 * Manages Firebase user authentication state.
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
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
  setSoftRole: (role: 'citizen' | 'operator' | 'admin') => Promise<void>;
  initializeSoftRole: () => Promise<void>;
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

  logout: () => {
    AsyncStorage.removeItem('alertiq_soft_role');
    set({
      user: null,
      profile: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
    });
  },

  setSoftRole: async (role) => {
    await AsyncStorage.setItem('alertiq_soft_role', role);
    set((state) => ({
      profile: state.profile
        ? { ...state.profile, role }
        : {
            uid: 'mock-user-123',
            email: 'demo@alertiq.com',
            displayName: role === 'operator' ? 'Command Operator' : 'Citizen Reporter',
            role,
            lastLogin: new Date().toISOString(),
            createdAt: new Date().toISOString(),
          },
      isAuthenticated: true, // Auto-authenticate for the demo
    }));
  },

  initializeSoftRole: async () => {
    try {
      const role = await AsyncStorage.getItem('alertiq_soft_role');
      if (role) {
        set((state) => ({
          profile: state.profile
            ? { ...state.profile, role: role as 'citizen' | 'operator' | 'admin' }
            : {
                uid: 'mock-user-123',
                email: 'demo@alertiq.com',
                displayName: role === 'operator' ? 'Command Operator' : 'Citizen Reporter',
                role: role as 'citizen' | 'operator' | 'admin',
                lastLogin: new Date().toISOString(),
                createdAt: new Date().toISOString(),
              },
          isAuthenticated: true,
          isLoading: false,
        }));
      } else {
        set({ isLoading: false });
      }
    } catch (e) {
      set({ isLoading: false });
    }
  },
}));
