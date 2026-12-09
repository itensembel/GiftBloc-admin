import { cn } from "@/lib/utils";

/** GiftBloc mark + "Admin" label. */
export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 32 32" aria-hidden="true" className="h-7 w-7">
        <rect width="32" height="32" rx="4" fill="#0e1726" />
        <rect x="13.5" y="0" width="5" height="32" fill="#c8a06a" />
        <rect x="0" y="13.5" width="32" height="5" fill="#c8a06a" />
        <rect x="11" y="11" width="10" height="10" rx="2" fill="#0e1726" />
        <rect x="13.5" y="13.5" width="5" height="5" rx="1" fill="#c8a06a" />
      </svg>
      <span className="text-[17px] font-extrabold tracking-[-0.03em]">
        Gift<span className="text-brass">Bloc</span>
        <span className="ml-2 rounded-sm bg-mist px-1.5 py-0.5 align-middle text-[11px] font-bold uppercase tracking-wider text-muted">
          Admin
        </span>
      </span>
    </span>
  );
}
