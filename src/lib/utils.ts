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

const dateFormatter = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });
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
export function getErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export const websiteUrl = (process.env.NEXT_PUBLIC_WEBSITE_URL || "http://localhost:3000").replace(/\/+$/, "");
