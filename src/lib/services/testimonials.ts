import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";

import { getDb } from "@/lib/firebase";
import { mapTestimonial } from "@/lib/services/mappers";
import type { Testimonial, TestimonialInput } from "@/types";

/** Customer quotes shown on the homepage. Only active ones are public. */
const COLLECTION = "testimonials";

export function subscribeTestimonials(
  onChange: (testimonials: Testimonial[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(getDb(), COLLECTION),
    (snapshot) =>
      onChange(snapshot.docs.map((d) => mapTestimonial(d.id, d.data())).sort((a, b) => a.order - b.order)),
    onError,
  );
}

const clean = (input: TestimonialInput) => ({
  name: input.name.trim(),
  role: input.role.trim(),
  company: input.company.trim(),
  quote: input.quote.trim(),
  active: input.active,
});

export async function createTestimonial(input: TestimonialInput, existing: Testimonial[]): Promise<void> {
  const nextOrder = existing.reduce((max, item) => Math.max(max, item.order), 0) + 1;
  await addDoc(collection(getDb(), COLLECTION), { ...clean(input), order: nextOrder });
}

export async function updateTestimonial(id: string, input: TestimonialInput): Promise<void> {
  await updateDoc(doc(getDb(), COLLECTION, id), clean(input));
}

export async function setTestimonialActive(id: string, active: boolean): Promise<void> {
  await updateDoc(doc(getDb(), COLLECTION, id), { active });
}

export async function reorderTestimonials(orderedIds: string[]): Promise<void> {
  const db = getDb();
  const batch = writeBatch(db);
  orderedIds.forEach((id, index) => batch.update(doc(db, COLLECTION, id), { order: index + 1 }));
  await batch.commit();
}

export async function deleteTestimonial(id: string): Promise<void> {
  await deleteDoc(doc(getDb(), COLLECTION, id));
}
