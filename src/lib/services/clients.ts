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
import { mapClient } from "@/lib/services/mappers";
import type { Client, ClientInput } from "@/types";

/** Customer logos shown in the homepage "Trusted by" strip. */
const COLLECTION = "clients";

export function subscribeClients(onChange: (clients: Client[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(
    collection(getDb(), COLLECTION),
    (snapshot) => onChange(snapshot.docs.map((d) => mapClient(d.id, d.data())).sort((a, b) => a.order - b.order)),
    onError,
  );
}

const clean = (input: ClientInput) => ({
  name: input.name.trim(),
  logoUrl: input.logoUrl,
  logoPublicId: input.logoPublicId,
});

export async function createClient(input: ClientInput, existing: Client[]): Promise<void> {
  const nextOrder = existing.reduce((max, client) => Math.max(max, client.order), 0) + 1;
  await addDoc(collection(getDb(), COLLECTION), { ...clean(input), order: nextOrder });
}

export async function updateClient(client: Client, input: ClientInput): Promise<void> {
  await updateDoc(doc(getDb(), COLLECTION, client.id), clean(input));
  if (client.logoPublicId && client.logoPublicId !== input.logoPublicId) {
    await deleteImages([client.logoPublicId]);
  }
}

export async function reorderClients(orderedIds: string[]): Promise<void> {
  const db = getDb();
  const batch = writeBatch(db);
  orderedIds.forEach((id, index) => batch.update(doc(db, COLLECTION, id), { order: index + 1 }));
  await batch.commit();
}

export async function deleteClient(client: Client): Promise<void> {
  await deleteDoc(doc(getDb(), COLLECTION, client.id));
  await deleteImages([client.logoPublicId]);
}
