import { cn } from "@/lib/utils";

/** Small presentational building blocks shared across admin pages. */

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-[-0.02em]">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-lg border border-line bg-white", className)}>{children}</div>;
}

type BadgeTone = "neutral" | "success" | "warning" | "accent" | "info";

const badgeTones: Record<BadgeTone, string> = {
  neutral: "bg-mist text-ink-soft",
  success: "bg-emerald-50 text-emerald-700",
  warning: "bg-amber-50 text-amber-700",
  accent: "bg-brass-soft text-brass",
  info: "bg-sky-50 text-sky-700",
};

export function Badge({ tone = "neutral", children }: { tone?: BadgeTone; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-sm px-2 py-0.5 text-[12px] font-semibold", badgeTones[tone])}>
      {children}
    </span>
  );
}

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-dashed border-line bg-white px-6 py-16 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-md bg-mist text-muted">{icon}</div>
      <h3 className="mt-4 text-base font-bold">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorNotice({ error }: { error: Error }) {
  const isPermission = /permission/i.test(error.message);
  return (
    <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
      {isPermission
        ? "Permission denied. Make sure the Firestore security rules are deployed and your account is in the admins collection."
        : `Could not load data: ${error.message}`}
    </div>
  );
}
