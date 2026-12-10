/**
 * Firestore document shapes managed by the admin panel.
 * Timestamps are converted to epoch milliseconds when read.
 */

export interface UploadedImage {
  url: string;
  publicId: string;
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  description: string;
  images: UploadedImage[];
  categoryId: string | null;
  categoryName: string | null;
  minQuantity: number | null;
  /** Optional indicative price per unit, shown as "From ₹X". */
  price: number | null;
  featured: boolean;
  visible: boolean;
  createdAt: number;
  updatedAt: number;
}

/** Fields editable through the product form. */
export type ProductInput = Pick<
  Product,
  "title" | "description" | "images" | "categoryId" | "minQuantity" | "price" | "featured" | "visible"
>;

/**
 * Admin-only pricing record, stored in `productCosts/{productId}` so the
 * supplier price never reaches the public website. The public price on the
 * product is supplierPrice + markupPercent.
 */
export interface ProductCost {
  productId: string;
  supplierPrice: number | null;
  markupPercent: number;
}

export type ProductCostInput = Pick<ProductCost, "supplierPrice" | "markupPercent">;

export interface Category {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  imagePublicId: string | null;
  order: number;
}

export type CategoryInput = Pick<Category, "name" | "imageUrl" | "imagePublicId" | "order">;

export interface Slide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  imageUrl: string | null;
  imagePublicId: string | null;
  ctaLabel: string;
  ctaHref: string;
  order: number;
  active: boolean;
}

export type SlideInput = Omit<Slide, "id" | "order">;

export type EnquiryStatus = "new" | "contacted" | "closed";

export interface Enquiry {
  id: string;
  name: string;
  phone: string;
  quantity: number | null;
  message: string | null;
  company: string | null;
  city: string | null;
  productId: string | null;
  productTitle: string | null;
  productSlug: string | null;
  source: "product" | "contact";
  status: EnquiryStatus;
  createdAt: number;
}

/** A customer brand shown in the "Trusted by" logo strip. */
export interface Client {
  id: string;
  name: string;
  logoUrl: string | null;
  logoPublicId: string | null;
  order: number;
}

export type ClientInput = Pick<Client, "name" | "logoUrl" | "logoPublicId">;

/** A customer quote shown on the homepage. Only real, approved feedback should be added. */
export interface Testimonial {
  id: string;
  name: string;
  role: string;
  company: string;
  quote: string;
  order: number;
  active: boolean;
}

export type TestimonialInput = Pick<Testimonial, "name" | "role" | "company" | "quote" | "active">;

/** Editable site-wide copy stored in the single `settings/site` document. */
export interface SiteSettings {
  announcement: string;
  heroTitle: string;
  heroSubtitle: string;
}

/** Cloudinary sub-folders the upload API accepts. */
export type MediaFolder = "products" | "slides" | "categories" | "clients";
