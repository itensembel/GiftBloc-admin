import {
  collection,
  deleteDoc,
  doc,
  limit as limitTo,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  type Unsubscribe,
} from "firebase/firestore";

import { getDb } from "@/lib/firebase";
import { mapEnquiry } from "@/lib/services/mappers";
import type { Enquiry, EnquiryStatus } from "@/types";

const COLLECTION = "enquiries";

/** Live list of the most recent enquiries, newest first. */
export function subscribeEnquiries(
  onChange: (enquiries: Enquiry[]) => void,
  onError: (error: Error) => void,
  max = 500,
): Unsubscribe {
  return onSnapshot(
    query(collection(getDb(), COLLECTION), orderBy("createdAt", "desc"), limitTo(max)),
    (snapshot) => onChange(snapshot.docs.map((d) => mapEnquiry(d.id, d.data()))),
    onError,
  );
}

export async function setEnquiryStatus(id: string, status: EnquiryStatus): Promise<void> {
  await updateDoc(doc(getDb(), COLLECTION, id), { status });
}

export async function deleteEnquiry(id: string): Promise<void> {
  await deleteDoc(doc(getDb(), COLLECTION, id));
}
