import { Timestamp, type DocumentData } from "firebase/firestore";

import type { Category, Enquiry, EnquiryStatus, Product, Slide, UploadedImage } from "@/types";

/** Defensive converters from raw Firestore data to typed objects. */

const str = (value: unknown, fallback = ""): string => (typeof value === "string" ? value : fallback);
const num = (value: unknown, fallback = 0): number => (typeof value === "number" && Number.isFinite(value) ? value : fallback);
const nullableStr = (value: unknown): string | null => (typeof value === "string" && value ? value : null);

function toMillis(value: unknown): number {
  return value instanceof Timestamp ? value.toMillis() : num(value);
}

function toImages(value: unknown): UploadedImage[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => ({ url: str(item?.url), publicId: str(item?.publicId) }))
    .filter((image) => image.url.length > 0);
}

export function mapProduct(id: string, data: DocumentData): Product {
  const minQuantity = num(data.minQuantity);
  return {
    id,
    title: str(data.title, "Untitled product"),
    slug: str(data.slug, id),
    description: str(data.description),
    images: toImages(data.images),
    categoryId: nullableStr(data.categoryId),
    categoryName: nullableStr(data.categoryName),
    minQuantity: minQuantity > 0 ? minQuantity : null,
    featured: data.featured === true,
    visible: data.visible === true,
    createdAt: toMillis(data.createdAt),
    updatedAt: toMillis(data.updatedAt),
  };
}

export function mapCategory(id: string, data: DocumentData): Category {
  return {
    id,
    name: str(data.name, "Untitled"),
    slug: str(data.slug, id),
    imageUrl: nullableStr(data.imageUrl),
    imagePublicId: nullableStr(data.imagePublicId),
    order: num(data.order),
  };
}

export function mapSlide(id: string, data: DocumentData): Slide {
  return {
    id,
    eyebrow: str(data.eyebrow),
    title: str(data.title),
    subtitle: str(data.subtitle),
    imageUrl: nullableStr(data.imageUrl),
    imagePublicId: nullableStr(data.imagePublicId),
    ctaLabel: str(data.ctaLabel),
    ctaHref: str(data.ctaHref),
    order: num(data.order),
    active: data.active === true,
  };
}

const ENQUIRY_STATUSES: EnquiryStatus[] = ["new", "contacted", "closed"];

export function mapEnquiry(id: string, data: DocumentData): Enquiry {
  const quantity = num(data.quantity);
  return {
    id,
    name: str(data.name),
    phone: str(data.phone),
    quantity: quantity > 0 ? quantity : null,
    message: nullableStr(data.message),
    productId: nullableStr(data.productId),
    productTitle: nullableStr(data.productTitle),
    productSlug: nullableStr(data.productSlug),
    source: data.source === "product" ? "product" : "contact",
    status: ENQUIRY_STATUSES.includes(data.status) ? data.status : "new",
    createdAt: toMillis(data.createdAt),
  };
}
