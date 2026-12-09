"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { getAuthErrorMessage, useAuth } from "@/components/auth/AuthProvider";
import { SetupNotice } from "@/components/auth/SetupNotice";
import { Brand } from "@/components/layout/Brand";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Form";
import { isFirebaseConfigured } from "@/lib/firebase";

export default function LoginPage() {
  const router = useRouter();
  const { status, signIn, resetPassword } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Already signed in → go straight to the dashboard.
  useEffect(() => {
    if (status === "admin") router.replace("/");
  }, [status, router]);

  if (!isFirebaseConfigured) return <SetupNotice />;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await signIn(email, password);
    } catch (signInError) {
      setError(getAuthErrorMessage(signInError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = async () => {
    if (!email.trim()) {
      setError("Enter your email address first, then choose “Forgot password”.");
      return;
    }
    // The same message is shown either way so the form never reveals which emails exist.
    await resetPassword(email).catch(() => undefined);
    toast.success("If the account exists, a reset link has been sent to your email.");
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <Brand />
          <h1 className="mt-10 text-2xl font-bold tracking-[-0.02em]">Sign in</h1>
          <p className="mt-1 text-sm text-muted">Manage products, the homepage carousel and enquiries.</p>

          <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-5" noValidate>
            <Field label="Email" htmlFor="email">
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </Field>
            <Field label="Password" htmlFor="password">
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </Field>

            {error && (
              <p className="rounded-md bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert">
                {error}
              </p>
            )}

            <Button type="submit" isLoading={isSubmitting} className="h-11">
              Sign in
            </Button>
            <button
              type="button"
              onClick={() => void handleReset()}
              className="text-sm font-semibold text-muted hover:text-ink"
            >
              Forgot password?
            </button>
          </form>
        </div>
      </div>

      <div className="relative hidden overflow-hidden bg-ink lg:block" aria-hidden="true">
        <div className="absolute left-[38%] top-0 h-full w-20 bg-brass/30" />
        <div className="absolute left-0 top-[42%] h-20 w-full bg-brass/20" />
        <div className="absolute bottom-12 left-12 right-12 text-white">
          <p className="text-3xl font-bold leading-tight tracking-[-0.02em]">Corporate gifting, built for teams.</p>
          <p className="mt-3 text-white/60">GiftBloc administration</p>
        </div>
      </div>
    </div>
  );
}
