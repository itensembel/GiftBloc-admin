"use client";

import { useMemo, useState } from "react";
import { MessageSquareText } from "lucide-react";

import { EnquiryList, STATUS_LABELS } from "@/components/enquiries/EnquiryList";
import { Card, EmptyState, ErrorNotice, PageHeader } from "@/components/ui/Display";
import { PageLoader } from "@/components/ui/Spinner";
import { useSubscription } from "@/lib/hooks";
import { subscribeEnquiries } from "@/lib/services/enquiries";
import { cn } from "@/lib/utils";
import type { Enquiry, EnquiryStatus } from "@/types";

type Filter = "all" | EnquiryStatus;

/** Every enquiry submitted on the website (WhatsApp is the primary channel; this is the record). */
export default function EnquiriesPage() {
  const { data: enquiries, isLoading, error } = useSubscription<Enquiry[]>(subscribeEnquiries, []);
  const [filter, setFilter] = useState<Filter>("all");

  const counts = useMemo(() => {
    const result: Record<Filter, number> = { all: enquiries.length, new: 0, contacted: 0, closed: 0 };
    enquiries.forEach((enquiry) => (result[enquiry.status] += 1));
    return result;
  }, [enquiries]);

  const visible = filter === "all" ? enquiries : enquiries.filter((enquiry) => enquiry.status === filter);
  const filters: { value: Filter; label: string }[] = [
    { value: "all", label: "All" },
    ...(Object.keys(STATUS_LABELS) as EnquiryStatus[]).map((status) => ({ value: status, label: STATUS_LABELS[status] })),
  ];

  return (
    <>
      <PageHeader title="Enquiries" description="Requests sent from the website. Update the status as you follow up." />

      {error && <ErrorNotice error={error} />}

      {isLoading ? (
        <PageLoader />
      ) : enquiries.length === 0 ? (
        <EmptyState
          icon={<MessageSquareText className="h-5 w-5" />}
          title="No enquiries yet"
          description="Enquiries submitted on the website will appear here."
        />
      ) : (
        <Card>
          <div className="flex gap-1 overflow-x-auto border-b border-line p-4">
            {filters.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setFilter(option.value)}
                className={cn(
                  "h-8 shrink-0 rounded-md px-3 text-[13px] font-semibold transition-colors",
                  filter === option.value ? "bg-ink text-white" : "text-ink-soft hover:bg-mist",
                )}
              >
                {option.label} <span className="ml-1 opacity-60">{counts[option.value]}</span>
              </button>
            ))}
          </div>
          {visible.length > 0 ? (
            <EnquiryList enquiries={visible} />
          ) : (
            <p className="p-8 text-center text-sm text-muted">No enquiries with this status.</p>
          )}
        </Card>
      )}
    </>
  );
}
