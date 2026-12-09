"use client";

import Link from "next/link";
import { ArrowRight, Eye, GalleryHorizontalEnd, MessageSquareText, Package, Plus, Star } from "lucide-react";

import { EnquiryList } from "@/components/enquiries/EnquiryList";
import { buttonStyles } from "@/components/ui/Button";
import { Card, ErrorNotice, PageHeader } from "@/components/ui/Display";
import { useSubscription } from "@/lib/hooks";
import { subscribeEnquiries } from "@/lib/services/enquiries";
import { subscribeProducts } from "@/lib/services/products";
import { subscribeSlides } from "@/lib/services/slides";
import type { Enquiry, Product, Slide } from "@/types";

/** Overview: key numbers, recent enquiries and shortcuts. */
export default function DashboardPage() {
  const products = useSubscription<Product[]>(subscribeProducts, []);
  const enquiries = useSubscription<Enquiry[]>(subscribeEnquiries, []);
  const slides = useSubscription<Slide[]>(subscribeSlides, []);

  const isLoading = products.isLoading || enquiries.isLoading || slides.isLoading;
  const error = products.error ?? enquiries.error ?? slides.error;
  const show = (value: number) => (isLoading ? "—" : value);

  const stats = [
    { label: "Products", value: show(products.data.length), icon: Package, href: "/products" },
    { label: "Visible on site", value: show(products.data.filter((p) => p.visible).length), icon: Eye, href: "/products" },
    { label: "Featured", value: show(products.data.filter((p) => p.featured).length), icon: Star, href: "/products" },
    {
      label: "New enquiries",
      value: show(enquiries.data.filter((e) => e.status === "new").length),
      icon: MessageSquareText,
      href: "/enquiries",
    },
  ];

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="An overview of your catalogue and incoming enquiries."
        actions={
          <Link href="/products/new" className={buttonStyles()}>
            <Plus className="h-4 w-4" /> Add product
          </Link>
        }
      />

      {error && <ErrorNotice error={error} />}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, href }) => (
          <Link key={label} href={href} className="rounded-lg border border-line bg-white p-5 transition-colors hover:border-ink-soft">
            <Icon className="h-5 w-5 text-brass" strokeWidth={1.75} />
            <p className="mt-4 text-3xl font-bold tracking-[-0.02em]">{value}</p>
            <p className="mt-1 text-sm text-muted">{label}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
            <h2 className="text-sm font-bold">Recent enquiries</h2>
            <Link href="/enquiries" className="inline-flex items-center gap-1 text-[13px] font-semibold text-ink-soft hover:text-ink">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {enquiries.data.length > 0 ? (
            <EnquiryList enquiries={enquiries.data.slice(0, 6)} compact />
          ) : (
            <p className="p-8 text-center text-sm text-muted">{isLoading ? "Loading…" : "No enquiries yet."}</p>
          )}
        </Card>

        <Card className="p-5">
          <GalleryHorizontalEnd className="h-5 w-5 text-brass" strokeWidth={1.75} />
          <h2 className="mt-4 text-sm font-bold">Homepage carousel</h2>
          <p className="mt-1 text-sm text-muted">
            {isLoading
              ? "Loading…"
              : `${slides.data.filter((s) => s.active).length} active of ${slides.data.length} slide${slides.data.length === 1 ? "" : "s"}.`}
          </p>
          <Link href="/carousel" className={buttonStyles({ variant: "secondary", className: "mt-5 w-full" })}>
            Manage carousel
          </Link>
        </Card>
      </div>
    </>
  );
}
