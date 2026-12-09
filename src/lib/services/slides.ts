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
import { deleteImages } from "@/lib/media";
import { mapSlide } from "@/lib/services/mappers";
import type { Slide, SlideInput } from "@/types";

const COLLECTION = "slides";

export function subscribeSlides(onChange: (slides: Slide[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(
    collection(getDb(), COLLECTION),
    (snapshot) => onChange(snapshot.docs.map((d) => mapSlide(d.id, d.data())).sort((a, b) => a.order - b.order)),
    onError,
  );
}

function clean(input: SlideInput) {
  return {
    eyebrow: input.eyebrow.trim(),
    title: input.title.trim(),
    subtitle: input.subtitle.trim(),
    imageUrl: input.imageUrl,
    imagePublicId: input.imagePublicId,
    ctaLabel: input.ctaLabel.trim(),
    ctaHref: input.ctaHref.trim(),
    active: input.active,
  };
}

/** New slides are appended to the end of the carousel. */
export async function createSlide(input: SlideInput, existing: Slide[]): Promise<void> {
  const nextOrder = existing.reduce((max, slide) => Math.max(max, slide.order), 0) + 1;
  await addDoc(collection(getDb(), COLLECTION), { ...clean(input), order: nextOrder });
}

export async function updateSlide(slide: Slide, input: SlideInput): Promise<void> {
  await updateDoc(doc(getDb(), COLLECTION, slide.id), clean(input));
  if (slide.imagePublicId && slide.imagePublicId !== input.imagePublicId) {
    await deleteImages([slide.imagePublicId]);
  }
}

export async function setSlideActive(id: string, active: boolean): Promise<void> {
  await updateDoc(doc(getDb(), COLLECTION, id), { active });
}

/** Persists a new order for all slides in one atomic batch. */
export async function reorderSlides(orderedIds: string[]): Promise<void> {
  const db = getDb();
  const batch = writeBatch(db);
  orderedIds.forEach((id, index) => batch.update(doc(db, COLLECTION, id), { order: index + 1 }));
  await batch.commit();
}

export async function deleteSlide(slide: Slide): Promise<void> {
  await deleteDoc(doc(getDb(), COLLECTION, slide.id));
  await deleteImages([slide.imagePublicId]);
}
