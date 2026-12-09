"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import { getDb, getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";

type AuthStatus = "loading" | "signed-out" | "admin";

interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Error raised when a valid Firebase user is not on the admin allow-list. */
const NOT_ADMIN_MESSAGE = "This account does not have admin access.";

async function isAdminUser(user: User): Promise<boolean> {
  try {
    const snapshot = await getDoc(doc(getDb(), "admins", user.uid));
    return snapshot.exists();
  } catch {
    return false;
  }
}

/**
 * Holds the signed-in admin for the whole app.
 * A user counts as an admin only if `admins/{uid}` exists in Firestore;
 * any other account is signed out immediately.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(isFirebaseConfigured ? "loading" : "signed-out");
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const auth = getFirebaseAuth();

    return onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setStatus("signed-out");
        return;
      }
      if (await isAdminUser(firebaseUser)) {
        setUser(firebaseUser);
        setStatus("admin");
      } else {
        await firebaseSignOut(auth);
      }
    });
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const auth = getFirebaseAuth();
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    if (!(await isAdminUser(credential.user))) {
      await firebaseSignOut(auth);
      throw new Error(NOT_ADMIN_MESSAGE);
    }
  }, []);

  const signOut = useCallback(() => firebaseSignOut(getFirebaseAuth()), []);

  const resetPassword = useCallback((email: string) => sendPasswordResetEmail(getFirebaseAuth(), email.trim()), []);

  const value = useMemo(
    () => ({ status, user, signIn, signOut, resetPassword }),
    [status, user, signIn, signOut, resetPassword],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>.");
  return context;
}

/** Maps Firebase auth error codes to friendly messages. */
export function getAuthErrorMessage(error: unknown): string {
  const code = (error as { code?: string })?.code ?? "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-email":
      return "Incorrect email or password.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a few minutes and try again.";
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again.";
    default:
      return error instanceof Error && error.message === NOT_ADMIN_MESSAGE
        ? NOT_ADMIN_MESSAGE
        : "Sign in failed. Please try again.";
  }
}
