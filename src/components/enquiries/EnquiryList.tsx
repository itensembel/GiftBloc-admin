"use client";

import { ExternalLink, Phone, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Display";
import { Select } from "@/components/ui/Form";
import { deleteEnquiry, setEnquiryStatus } from "@/lib/services/enquiries";
import { cn, formatDateTime, getErrorMessage, websiteUrl } from "@/lib/utils";
import type { Enquiry, EnquiryStatus } from "@/types";

export const STATUS_LABELS: Record<EnquiryStatus, string> = {
  new: "New",
  contacted: "Contacted",
  closed: "Closed",
};

const STATUS_TONES = { new: "info", contacted: "warning", closed: "neutral" } as const;

/** WhatsApp link to reply to a customer directly from the admin panel. */
function replyUrl(enquiry: Enquiry): string {
  const digits = enquiry.phone.replace(/\D/g, "");
  const greeting = `Hello ${enquiry.name.split(" ")[0]}, thank you for your enquiry${
    enquiry.productTitle ? ` about "${enquiry.productTitle}"` : ""
  } with GiftBloc.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(greeting)}`;
}

interface EnquiryListProps {
  enquiries: Enquiry[];
  /** Compact mode hides actions (used on the dashboard). */
  compact?: boolean;
}

export function EnquiryList({ enquiries, compact = false }: EnquiryListProps) {
  const changeStatus = async (enquiry: Enquiry, status: EnquiryStatus) => {
    try {
      await setEnquiryStatus(enquiry.id, status);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const remove = async (enquiry: Enquiry) => {
    if (!window.confirm(`Delete the enquiry from ${enquiry.name}? This cannot be undone.`)) return;
    try {
      await deleteEnquiry(enquiry.id);
      toast.success("Enquiry deleted.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <ul className="divide-y divide-line">
      {enquiries.map((enquiry) => (
        <li key={enquiry.id} className={cn("flex flex-col gap-3 p-4 lg:flex-row lg:items-start", compact && "lg:items-center")}>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-semibold">{enquiry.name}</p>
              <Badge tone={STATUS_TONES[enquiry.status]}>{STATUS_LABELS[enquiry.status]}</Badge>
              <span className="text-[13px] text-muted">{formatDateTime(enquiry.createdAt)}</span>
            </div>
            <p className="mt-1 text-sm text-ink-soft">
              {enquiry.productTitle ? (
                <>
                  {enquiry.quantity ? `${enquiry.quantity} × ` : ""}
                  {enquiry.productSlug ? (
                    <a
                      href={`${websiteUrl}/products/${enquiry.productSlug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-ink hover:underline"
                    >
                      {enquiry.productTitle}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    enquiry.productTitle
                  )}
                </>
              ) : (
                <>{enquiry.quantity ? `General enquiry · ${enquiry.quantity} units` : "General enquiry"}</>
              )}
            </p>
            {(enquiry.company || enquiry.city) && (
              <p className="mt-0.5 text-[13px] text-muted">{[enquiry.company, enquiry.city].filter(Boolean).join(" · ")}</p>
            )}
            {enquiry.message && !compact && (
              <p className="mt-2 whitespace-pre-line rounded-md bg-mist px-3 py-2 text-sm text-ink-soft">{enquiry.message}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a href={`tel:${enquiry.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink">
              <Phone className="h-3.5 w-3.5" />
              {enquiry.phone}
            </a>
            {!compact && (
              <>
                <a
                  href={replyUrl(enquiry)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center rounded-md bg-[#128c4b] px-3 text-[13px] font-semibold text-white hover:bg-[#0f7a41]"
                >
                  Reply on WhatsApp
                </a>
                <Select
                  aria-label="Status"
                  value={enquiry.status}
                  onChange={(event) => void changeStatus(enquiry, event.target.value as EnquiryStatus)}
                  className="h-8 w-auto text-[13px]"
                >
                  {Object.entries(STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void remove(enquiry)}
                  aria-label="Delete enquiry"
                  title="Delete"
                  className="w-8 px-0 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
