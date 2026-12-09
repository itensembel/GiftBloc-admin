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
  featured: boolean;
  visible: boolean;
  createdAt: number;
  updatedAt: number;
}

/** Fields editable through the product form. */
export type ProductInput = Pick<
  Product,
  "title" | "description" | "images" | "categoryId" | "minQuantity" | "featured" | "visible"
>;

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
  productId: string | null;
  productTitle: string | null;
  productSlug: string | null;
  source: "product" | "contact";
  status: EnquiryStatus;
  createdAt: number;
}

/** Cloudinary sub-folders the upload API accepts. */
export type MediaFolder = "products" | "slides" | "categories";
