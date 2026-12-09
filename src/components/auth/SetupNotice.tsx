import { Brand } from "@/components/layout/Brand";

/** Shown instead of the app until the Firebase environment variables are provided. */
export function SetupNotice() {
  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-lg border border-line bg-white p-8">
        <Brand />
        <h1 className="mt-6 text-xl font-bold">Finish setting up the admin panel</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Firebase credentials are missing. Copy <code className="rounded-sm bg-mist px-1">.env.example</code> to{" "}
          <code className="rounded-sm bg-mist px-1">.env.local</code> (or add the variables in Vercel), fill in the{" "}
          <code className="rounded-sm bg-mist px-1">NEXT_PUBLIC_FIREBASE_*</code> and{" "}
          <code className="rounded-sm bg-mist px-1">CLOUDINARY_*</code> values, then restart.
        </p>
      </div>
    </div>
  );
}
