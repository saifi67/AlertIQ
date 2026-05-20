/**
 * AlertIQ CIRO — Firebase Auth Service
 * Provides signIn, signUp, signOut, and auth state listener.
 */

import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged as firebaseOnAuthStateChanged,
  updateProfile,
  User,
  UserCredential,
  Unsubscribe,
} from 'firebase/auth';
import { getFirebaseAuth } from './config';
import { setUserDocument } from './firestore';
import type { AlertIQUser } from '@/services/agents/types';

export type FirebaseUser = User;

/**
 * Sign in with email and password
 */
export async function signIn(email: string, password: string): Promise<UserCredential> {
  const auth = getFirebaseAuth();
  const credential = await signInWithEmailAndPassword(auth, email, password);

  // Update the user document with last login
  await setUserDocument({
    uid: credential.user.uid,
    email: credential.user.email ?? email,
    displayName: credential.user.displayName ?? email.split('@')[0],
    role: 'operator',
    lastLogin: new Date().toISOString(),
    createdAt: credential.user.metadata.creationTime ?? new Date().toISOString(),
  });

  return credential;
}

/**
 * Create a new user account
 */
export async function signUp(
  email: string,
  password: string,
  displayName: string,
): Promise<UserCredential> {
  const auth = getFirebaseAuth();
  const credential = await createUserWithEmailAndPassword(auth, email, password);

  // Set the display name
  await updateProfile(credential.user, { displayName });

  // Create user document
  await setUserDocument({
    uid: credential.user.uid,
    email,
    displayName,
    role: 'operator',
    lastLogin: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  });

  return credential;
}

/**
 * Sign out the current user
 */
export async function signOut(): Promise<void> {
  const auth = getFirebaseAuth();
  await firebaseSignOut(auth);
}

/**
 * Listen for authentication state changes
 */
export function onAuthStateChanged(callback: (user: User | null) => void): Unsubscribe {
  const auth = getFirebaseAuth();
  return firebaseOnAuthStateChanged(auth, callback);
}

/**
 * Get the currently authenticated user, or null
 */
export function getCurrentUser(): User | null {
  const auth = getFirebaseAuth();
  return auth.currentUser;
}

/**
 * Convert Firebase User to AlertIQUser
 */
export function toAlertIQUser(user: User): AlertIQUser {
  return {
    uid: user.uid,
    email: user.email ?? '',
    displayName: user.displayName ?? user.email?.split('@')[0] ?? 'User',
    role: 'operator',
    lastLogin: new Date().toISOString(),
    createdAt: user.metadata.creationTime ?? new Date().toISOString(),
  };
}
