import { collection, deleteDoc, doc, getDoc, onSnapshot, serverTimestamp, setDoc, type Unsubscribe } from "firebase/firestore";

import { getDb } from "@/lib/firebase";
import { DEFAULT_MARKUP_PERCENT } from "@/lib/pricing";
import type { ProductCost, ProductCostInput } from "@/types";

/**
 * Supplier prices live in their own admin-only collection (see
 * firestore.rules) because product documents are publicly readable.
 */
const COLLECTION = "productCosts";

function mapCost(id: string, data: Record<string, unknown>): ProductCost {
  return {
    productId: id,
    supplierPrice: typeof data.supplierPrice === "number" && data.supplierPrice > 0 ? data.supplierPrice : null,
    markupPercent: typeof data.markupPercent === "number" ? data.markupPercent : DEFAULT_MARKUP_PERCENT,
  };
}

/** Live map of productId → cost record. */
export function subscribeProductCosts(
  onChange: (costs: Record<string, ProductCost>) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(getDb(), COLLECTION),
    (snapshot) => onChange(Object.fromEntries(snapshot.docs.map((d) => [d.id, mapCost(d.id, d.data())]))),
    onError,
  );
}

export async function getProductCost(productId: string): Promise<ProductCost | null> {
  const snapshot = await getDoc(doc(getDb(), COLLECTION, productId));
  return snapshot.exists() ? mapCost(snapshot.id, snapshot.data()) : null;
}

export async function saveProductCost(productId: string, input: ProductCostInput): Promise<void> {
  await setDoc(doc(getDb(), COLLECTION, productId), {
    supplierPrice: input.supplierPrice && input.supplierPrice > 0 ? input.supplierPrice : null,
    markupPercent: input.markupPercent,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteProductCost(productId: string): Promise<void> {
  await deleteDoc(doc(getDb(), COLLECTION, productId));
}
