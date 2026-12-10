import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}

/** Converts text into a URL-friendly slug: "Brass Desk Clock" → "brass-desk-clock". */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

export function formatDate(millis: number): string {
  return millis ? dateFormatter.format(millis) : "—";
}

export function formatDateTime(millis: number): string {
  return millis ? dateTimeFormatter.format(millis) : "—";
}

/** Extracts a readable message from an unknown error value. */
export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

/** Public website address; accepts it with or without "https://". */
export const websiteUrl = (() => {
  const value = (process.env.NEXT_PUBLIC_WEBSITE_URL || "").trim();
  if (!value) return "http://localhost:3000";
  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    return new URL(withScheme).origin;
  } catch {
    return "http://localhost:3000";
  }
})();

const priceFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** Formats a rupee amount, e.g. 1499 → "₹1,499". */
export function formatPrice(value: number): string {
  return priceFormatter.format(value);
}
