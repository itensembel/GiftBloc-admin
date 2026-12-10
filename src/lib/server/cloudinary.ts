import "server-only";

import { createHash } from "node:crypto";

import type { MediaFolder } from "@/types";

/**
 * Server-side Cloudinary helpers.
 * The API secret never leaves the server: the browser receives a short-lived
 * signature and uploads directly to Cloudinary with it.
 */

const ALLOWED_FOLDERS: MediaFolder[] = ["products", "slides", "categories", "clients"];

function getCredentials() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary is not configured. Add the CLOUDINARY_* variables to your environment.");
  }
  return { cloudName, apiKey, apiSecret };
}

export function getRootFolder(): string {
  return (process.env.CLOUDINARY_FOLDER || "giftbloc").replace(/^\/+|\/+$/g, "");
}

export function isAllowedFolder(folder: unknown): folder is MediaFolder {
  return typeof folder === "string" && (ALLOWED_FOLDERS as string[]).includes(folder);
}

/**
 * Cloudinary signature: SHA-1 of the alphabetically sorted parameters
 * (`key=value` joined with `&`) followed by the API secret.
 */
function sign(params: Record<string, string | number>, apiSecret: string): string {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1").update(payload + apiSecret).digest("hex");
}

export function createUploadSignature(folder: MediaFolder) {
  const { cloudName, apiKey, apiSecret } = getCredentials();
  const timestamp = Math.round(Date.now() / 1000);
  const fullFolder = `${getRootFolder()}/${folder}`;
  const signature = sign({ folder: fullFolder, timestamp }, apiSecret);
  return { cloudName, apiKey, timestamp, signature, folder: fullFolder };
}

/** Permanently deletes an image from Cloudinary. Only assets inside the GiftBloc root folder are allowed. */
export async function destroyImage(publicId: string): Promise<void> {
  if (!publicId.startsWith(`${getRootFolder()}/`)) {
    throw new Error(`Refusing to delete asset outside the ${getRootFolder()} folder.`);
  }

  const { cloudName, apiKey, apiSecret } = getCredentials();
  const timestamp = Math.round(Date.now() / 1000);
  const body = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    api_key: apiKey,
    signature: sign({ public_id: publicId, timestamp }, apiSecret),
  });

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
    method: "POST",
    body,
  });
  if (!response.ok) {
    throw new Error(`Cloudinary delete failed (${response.status}).`);
  }
}
