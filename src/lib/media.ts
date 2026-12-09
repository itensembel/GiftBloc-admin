import { getFirebaseAuth } from "@/lib/firebase";
import type { MediaFolder, UploadedImage } from "@/types";

/**
 * Browser-side image management.
 * Uploads go straight from the browser to Cloudinary using a signature
 * issued by our own API route, so large files never pass through Vercel.
 */

export const MAX_IMAGE_SIZE_MB = 10;
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

async function authorisedFetch(path: string, body: unknown): Promise<Response> {
  const user = getFirebaseAuth().currentUser;
  if (!user) throw new Error("Your session has expired. Please sign in again.");

  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${await user.getIdToken()}` },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? `Request failed (${response.status}).`);
  }
  return response;
}

export function validateImageFile(file: File): string | null {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return "Please upload a JPG, PNG, WebP or AVIF image.";
  if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) return `Images must be smaller than ${MAX_IMAGE_SIZE_MB} MB.`;
  return null;
}

export async function uploadImage(file: File, folder: MediaFolder): Promise<UploadedImage> {
  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);

  const signatureResponse = await authorisedFetch("/api/cloudinary/sign", { folder });
  const { cloudName, apiKey, timestamp, signature, folder: targetFolder } = (await signatureResponse.json()) as {
    cloudName: string;
    apiKey: string;
    timestamp: number;
    signature: string;
    folder: string;
  };

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("signature", signature);
  form.append("folder", targetFolder);

  const uploadResponse = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST",
    body: form,
  });
  if (!uploadResponse.ok) throw new Error("Image upload failed. Please try again.");

  const result = (await uploadResponse.json()) as { secure_url: string; public_id: string };
  return { url: result.secure_url, publicId: result.public_id };
}

/**
 * Deletes images from Cloudinary. Best-effort: a failure here only leaves an
 * unused file behind, so it is logged rather than surfaced to the user.
 */
export async function deleteImages(publicIds: Array<string | null | undefined>): Promise<void> {
  const ids = publicIds.filter((id): id is string => Boolean(id));
  for (let start = 0; start < ids.length; start += 20) {
    try {
      await authorisedFetch("/api/cloudinary/delete", { publicIds: ids.slice(start, start + 20) });
    } catch (error) {
      console.warn("[media] Could not delete images from Cloudinary", error);
    }
  }
}

/** Builds a resized Cloudinary thumbnail URL for previews in the admin UI. */
export function thumbnailUrl(url: string, width = 160, height = width): string {
  return url.includes("/upload/") ? url.replace("/upload/", `/upload/f_auto,q_auto,c_fill,w_${width},h_${height}/`) : url;
}
