import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  where,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";

import { getDb } from "@/lib/firebase";
import { deleteImages } from "@/lib/media";
import { mapCategory } from "@/lib/services/mappers";
import { slugify } from "@/lib/utils";
import type { Category, CategoryInput } from "@/types";

const COLLECTION = "categories";

export function subscribeCategories(
  onChange: (categories: Category[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(getDb(), COLLECTION),
    (snapshot) =>
      onChange(
        snapshot.docs
          .map((d) => mapCategory(d.id, d.data()))
          .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name)),
      ),
    onError,
  );
}

export async function createCategory(input: CategoryInput): Promise<void> {
  await addDoc(collection(getDb(), COLLECTION), {
    name: input.name.trim(),
    slug: slugify(input.name),
    imageUrl: input.imageUrl,
    imagePublicId: input.imagePublicId,
    order: input.order,
  });
}

/**
 * Updates a category. When the name changes, the denormalised `categoryName`
 * stored on its products is updated in the same batch so the site stays consistent.
 */
export async function updateCategory(category: Category, input: CategoryInput): Promise<void> {
  const db = getDb();
  const batch = writeBatch(db);
  const name = input.name.trim();

  batch.update(doc(db, COLLECTION, category.id), {
    name,
    slug: slugify(name),
    imageUrl: input.imageUrl,
    imagePublicId: input.imagePublicId,
    order: input.order,
  });

  if (name !== category.name) {
    const products = await getDocs(query(collection(db, "products"), where("categoryId", "==", category.id)));
    products.docs.forEach((product) => batch.update(product.ref, { categoryName: name }));
  }

  await batch.commit();

  if (category.imagePublicId && category.imagePublicId !== input.imagePublicId) {
    await deleteImages([category.imagePublicId]);
  }
}

export async function countProductsInCategory(categoryId: string): Promise<number> {
  const snapshot = await getDocs(query(collection(getDb(), "products"), where("categoryId", "==", categoryId)));
  return snapshot.size;
}

/** Deletes a category. Callers should first ensure no products still use it. */
export async function deleteCategory(category: Category): Promise<void> {
  await deleteDoc(doc(getDb(), COLLECTION, category.id));
  await deleteImages([category.imagePublicId]);
}

