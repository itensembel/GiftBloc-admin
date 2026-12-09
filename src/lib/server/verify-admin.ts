import "server-only";

import { createRemoteJWKSet, jwtVerify } from "jose";

/**
 * Verifies that an API request comes from a signed-in GiftBloc admin.
 *
 * 1. The Firebase ID token (sent as `Authorization: Bearer <token>`) is
 *    verified against Google's public keys — no service account required.
 * 2. Admin status is confirmed by reading `admins/{uid}` through the
 *    Firestore REST API *as that user*; security rules only allow a user to
 *    read their own admin document, so a 200 response proves membership.
 */

const GOOGLE_JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"),
);

export class UnauthorizedError extends Error {
  constructor(message = "Unauthorized") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export async function verifyAdminRequest(request: Request): Promise<{ uid: string }> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error("Firebase project ID is not configured.");

  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw new UnauthorizedError("Missing authentication token.");

  let uid: string;
  try {
    const { payload } = await jwtVerify(token, GOOGLE_JWKS, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });
    if (!payload.sub) throw new Error("Token has no subject.");
    uid = payload.sub;
  } catch {
    throw new UnauthorizedError("Invalid or expired session. Please sign in again.");
  }

  const adminDocUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/admins/${uid}`;
  const response = await fetch(adminDocUrl, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!response.ok) throw new UnauthorizedError("This account does not have admin access.");

  return { uid };
}
