"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuth } from "@/components/auth/AuthProvider";
import { SetupNotice } from "@/components/auth/SetupNotice";
import { PageLoader } from "@/components/ui/Spinner";
import { isFirebaseConfigured } from "@/lib/firebase";

/**
 * Client-side route protection for the dashboard.
 * Real data security is enforced by Firestore rules and the API routes;
 * this guard only controls what the browser renders.
 */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isFirebaseConfigured && status === "signed-out") router.replace("/login");
  }, [status, router]);

  if (!isFirebaseConfigured) return <SetupNotice />;
  if (status !== "admin") return <PageLoader label="Checking your session…" />;
  return <>{children}</>;
}
