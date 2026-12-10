import { doc, onSnapshot, setDoc, type Unsubscribe } from "firebase/firestore";

import { getDb } from "@/lib/firebase";
import { mapSettings } from "@/lib/services/mappers";
import type { SiteSettings } from "@/types";

/** Site-wide editable copy lives in a single document: settings/site. */
const SETTINGS_PATH = ["settings", "site"] as const;

export function subscribeSettings(
  onChange: (settings: SiteSettings) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    doc(getDb(), ...SETTINGS_PATH),
    (snapshot) => onChange(mapSettings(snapshot.data())),
    onError,
  );
}

export async function saveSettings(settings: SiteSettings): Promise<void> {
  await setDoc(doc(getDb(), ...SETTINGS_PATH), {
    announcement: settings.announcement.trim(),
    heroTitle: settings.heroTitle.trim(),
    heroSubtitle: settings.heroSubtitle.trim(),
  });
}
