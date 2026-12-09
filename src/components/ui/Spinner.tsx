import { LoaderCircle } from "lucide-react";

import { cn } from "@/lib/utils";

export function Spinner({ className }: { className?: string }) {
  return <LoaderCircle className={cn("h-5 w-5 animate-spin", className)} aria-hidden="true" />;
}

/** Centred spinner used while a page's data loads. */
export function PageLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex min-h-[240px] items-center justify-center gap-3 text-sm text-muted" role="status">
      <Spinner />
      {label}
    </div>
  );
}
