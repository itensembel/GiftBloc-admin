import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";

import { getDb } from "@/lib/firebase";
import { deleteImages } from "@/lib/media";
import { mapProduct } from "@/lib/services/mappers";
import { deleteProductCost } from "@/lib/services/productCosts";
import { slugify } from "@/lib/utils";
import type { Category, Product, ProductInput } from "@/types";

const COLLECTION = "products";

/** Live list of all products (visible and hidden), newest first. */
export function subscribeProducts(onChange: (products: Product[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(
    collection(getDb(), COLLECTION),
    (snapshot) =>
      onChange(snapshot.docs.map((d) => mapProduct(d.id, d.data())).sort((a, b) => b.createdAt - a.createdAt)),
    onError,
  );
}

export async function getProduct(id: string): Promise<Product | null> {
  const snapshot = await getDoc(doc(getDb(), COLLECTION, id));
  return snapshot.exists() ? mapProduct(snapshot.id, snapshot.data()) : null;
}

/** Returns a slug that is not used by any other product ("gift-box", "gift-box-2", …). */
async function createUniqueSlug(title: string, ignoreId?: string): Promise<string> {
  const base = slugify(title) || "product";
  for (let attempt = 1; attempt < 50; attempt++) {
    const candidate = attempt === 1 ? base : `${base}-${attempt}`;
    const snapshot = await getDocs(query(collection(getDb(), COLLECTION), where("slug", "==", candidate)));
    if (snapshot.docs.every((d) => d.id === ignoreId)) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}

function toFirestoreFields(input: ProductInput, categories: Category[]) {
  const category = categories.find((item) => item.id === input.categoryId);
  return {
    title: input.title.trim(),
    description: input.description.trim(),
    images: input.images,
    categoryId: category?.id ?? null,
    // Denormalised so the website can show the category without an extra read.
    categoryName: category?.name ?? null,
    minQuantity: input.minQuantity && input.minQuantity > 0 ? input.minQuantity : null,
    price: input.price && input.price > 0 ? input.price : null,
    featured: input.featured,
    visible: input.visible,
  };
}

export async function createProduct(input: ProductInput, categories: Category[]): Promise<string> {
  const slug = await createUniqueSlug(input.title);
  const ref = await addDoc(collection(getDb(), COLLECTION), {
    ...toFirestoreFields(input, categories),
    slug,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

/**
 * Updates a product. The slug is kept stable so shared links keep working.
 * Images removed during editing are deleted from Cloudinary afterwards.
 */
export async function updateProduct(product: Product, input: ProductInput, categories: Category[]): Promise<void> {
  await updateDoc(doc(getDb(), COLLECTION, product.id), {
    ...toFirestoreFields(input, categories),
    updatedAt: serverTimestamp(),
  });

  const keptIds = new Set(input.images.map((image) => image.publicId));
  await deleteImages(product.images.filter((image) => !keptIds.has(image.publicId)).map((image) => image.publicId));
}

/** Quick toggles used from the product list (visibility / featured). */
export async function setProductFlags(id: string, flags: Partial<Pick<Product, "visible" | "featured">>): Promise<void> {
  await updateDoc(doc(getDb(), COLLECTION, id), { ...flags, updatedAt: serverTimestamp() });
}

export async function deleteProduct(product: Product): Promise<void> {
  await deleteDoc(doc(getDb(), COLLECTION, product.id));
  // The supplier-price record is admin-only bookkeeping; a failure here must not block the delete.
  await deleteProductCost(product.id).catch(() => undefined);
  await deleteImages(product.images.map((image) => image.publicId));
}
