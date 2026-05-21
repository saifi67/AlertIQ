/**
 * AlertIQ CIRO — Auth State Store (Zustand)
 * Manages Firebase user authentication state.
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from 'firebase/auth';
import type { AlertIQUser } from '@/services/agents/types';

// ─── Operator Password (default credentials) ──────────────────────────────
// Operator Email: operator@alertiq.pk
// Operator Password: AlertIQ2024!
export const OPERATOR_PASSWORD = 'AlertIQ2024!';

export function verifyOperatorPassword(input: string): boolean {
  return input === OPERATOR_PASSWORD;
}

interface AuthState {
  user: User | null;
  profile: AlertIQUser | null;
  defaultLocation: { name: string; latitude: number; longitude: number } | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  setUser: (user: User | null) => void;
  setProfile: (profile: AlertIQUser | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  logout: () => void;
  setSoftRole: (role: 'citizen' | 'operator' | 'admin') => Promise<void>;
  setDefaultLocation: (location: { name: string; latitude: number; longitude: number }) => Promise<void>;
  initializeSoftRole: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  profile: null,
  defaultLocation: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,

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
      defaultLocation: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
    });
  },

  setSoftRole: async (role) => {
    await AsyncStorage.setItem('alertiq_soft_role', role);
    const { user } = get();
    set((state) => ({
      profile: state.profile
        ? { ...state.profile, role }
        : {
            uid: user?.uid || 'demo-user',
            id: user?.uid || 'demo-user',
            email: user?.email || (role === 'operator' ? 'operator@alertiq.pk' : 'citizen@alertiq.pk'),
            displayName: user?.displayName || (role === 'operator' ? 'Command Operator' : 'Citizen Reporter'),
            role,
            lastLogin: new Date().toISOString(),
            createdAt: new Date().toISOString(),
          },
      isAuthenticated: true,
    }));
  },

  initializeSoftRole: async () => {
    try {
      const role = await AsyncStorage.getItem('alertiq_soft_role');
      const locationStr = await AsyncStorage.getItem('alertiq_default_location');
      const defaultLocation = locationStr ? JSON.parse(locationStr) : null;
      const { user } = get();

      if (role) {
        set((state) => ({
          profile: state.profile
            ? { ...state.profile, role: role as 'citizen' | 'operator' | 'admin' }
            : {
                uid: user?.uid || 'mock-user-123',
                id: user?.uid || 'mock-user-123',
                email: user?.email || (role === 'operator' ? 'operator@alertiq.pk' : 'citizen@alertiq.pk'),
                displayName: user?.displayName || (role === 'operator' ? 'Command Operator' : 'Citizen Reporter'),
                role: role as 'citizen' | 'operator' | 'admin',
                lastLogin: new Date().toISOString(),
                createdAt: new Date().toISOString(),
              },
          defaultLocation,
          isAuthenticated: true,
          isLoading: false,
        }));
      } else {
        set({ defaultLocation, isLoading: false });
      }
    } catch (e) {
      set({ isLoading: false });
    }
  },

  setDefaultLocation: async (location) => {
    await AsyncStorage.setItem('alertiq_default_location', JSON.stringify(location));
    set({ defaultLocation: location });
  },
}));
