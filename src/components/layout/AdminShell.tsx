"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Building2,
  ExternalLink,
  GalleryHorizontalEnd,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Package,
  Quote,
  Settings,
  Tags,
  X,
  type LucideIcon,
} from "lucide-react";

import { useAuth } from "@/components/auth/AuthProvider";
import { Brand } from "@/components/layout/Brand";
import { cn, websiteUrl } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Products", href: "/products", icon: Package },
  { label: "Carousel", href: "/carousel", icon: GalleryHorizontalEnd },
  { label: "Categories", href: "/categories", icon: Tags },
  { label: "Enquiries", href: "/enquiries", icon: MessageSquareText },
  { label: "Clients", href: "/clients", icon: Building2 },
  { label: "Testimonials", href: "/testimonials", icon: Quote },
  { label: "Settings", href: "/settings", icon: Settings },
];

/** Sidebar navigation + top bar wrapping every authenticated page. */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const [isNavOpen, setIsNavOpen] = useState(false);

  useEffect(() => setIsNavOpen(false), [pathname]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const navigation = (
    <nav aria-label="Admin" className="flex flex-1 flex-col gap-1 px-3 py-4">
      {NAV_ITEMS.map(({ label, href, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold transition-colors",
            isActive(href) ? "bg-ink text-white" : "text-ink-soft hover:bg-mist hover:text-ink",
          )}
        >
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
          {label}
        </Link>
      ))}

      <a
        href={websiteUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-auto flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold text-ink-soft hover:bg-mist hover:text-ink"
      >
        <ExternalLink className="h-[18px] w-[18px]" strokeWidth={1.75} />
        View website
      </a>
    </nav>
  );

  const account = (
    <div className="border-t border-line p-4">
      <p className="truncate text-[13px] text-muted" title={user?.email ?? ""}>
        {user?.email}
      </p>
      <button
        type="button"
        onClick={() => void signOut()}
        className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-ink-soft hover:text-red-600"
      >
        <LogOut className="h-4 w-4" /> Sign out
      </button>
    </div>
  );

  return (
    <div className="min-h-dvh lg:pl-64">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-line bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-line px-6">
          <Link href="/">
            <Brand />
          </Link>
        </div>
        {navigation}
        {account}
      </aside>

      {/* Mobile top bar + drawer */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-white px-4 lg:hidden">
        <Link href="/">
          <Brand />
        </Link>
        <button
          type="button"
          onClick={() => setIsNavOpen((open) => !open)}
          aria-label={isNavOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={isNavOpen}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md hover:bg-mist"
        >
          {isNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>
      {isNavOpen && (
        <div className="fixed inset-x-0 top-14 bottom-0 z-20 flex flex-col bg-white lg:hidden">
          {navigation}
          {account}
        </div>
      )}

      <main className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-8 lg:py-10">{children}</main>
    </div>
  );
}
