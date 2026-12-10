import { create } from 'zustand';
import type { User } from 'firebase/auth';
import type { AppUser } from '../types/models';

interface AuthState {
  status: 'loading' | 'anonymous' | 'signedIn';
  firebaseUser: User | null;
  profile: AppUser | null;
  /** True once the profile read for the current session has answered. */
  profileLoaded: boolean;
  setStatus: (status: AuthState['status']) => void;
  setFirebaseUser: (user: User | null) => void;
  setProfile: (profile: AppUser | null) => void;
  setProfileLoaded: (loaded: boolean) => void;
  reset: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'loading',
  firebaseUser: null,
  profile: null,
  profileLoaded: false,
  setStatus: (status) => set({ status }),
  setFirebaseUser: (firebaseUser) => set({ firebaseUser }),
  setProfile: (profile) => set({ profile, profileLoaded: true }),
  setProfileLoaded: (profileLoaded) => set({ profileLoaded }),
  reset: () => set({ status: 'anonymous', firebaseUser: null, profile: null, profileLoaded: false }),
}));
