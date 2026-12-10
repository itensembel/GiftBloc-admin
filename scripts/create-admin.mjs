/**
 * Creates (or updates) a GiftBloc admin account.
 *
 *   npm run create-admin
 *
 * Reads from .env.local:
 *   ADMIN_EMAIL                     Email used to sign in to the admin panel
 *   ADMIN_PASSWORD                  Password (min. 8 characters)
 *   FIREBASE_SERVICE_ACCOUNT_PATH   Path to the service-account JSON key
 *                                   (Firebase Console → Project settings → Service accounts)
 *
 * What it does:
 *   1. Creates the Firebase Auth user, or updates the password if it already exists.
 *   2. Writes admins/{uid} so the Firestore rules and the admin panel treat the user as an admin.
 *
 * Safe to run again at any time, e.g. to reset the password.
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

const email = process.env.ADMIN_EMAIL?.trim();
const password = process.env.ADMIN_PASSWORD ?? "";
const keyPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim();

if (!email) fail("ADMIN_EMAIL is empty in .env.local.");
if (password.length < 8) fail("ADMIN_PASSWORD in .env.local must be at least 8 characters.");
if (!keyPath) fail("FIREBASE_SERVICE_ACCOUNT_PATH is empty in .env.local.");

const absoluteKeyPath = resolve(keyPath);
if (!existsSync(absoluteKeyPath)) fail(`Service-account key not found at ${absoluteKeyPath}`);

const serviceAccount = JSON.parse(readFileSync(absoluteKeyPath, "utf8"));
const expectedProject = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
if (expectedProject && serviceAccount.project_id !== expectedProject) {
  fail(`The key is for project "${serviceAccount.project_id}", but .env.local uses "${expectedProject}".`);
}

initializeApp({ credential: cert(serviceAccount) });
const auth = getAuth();
const db = getFirestore();

async function upsertUser() {
  try {
    const existing = await auth.getUserByEmail(email);
    await auth.updateUser(existing.uid, { password, emailVerified: true, disabled: false });
    console.log(`• Existing user found — password updated (${email}).`);
    return existing;
  } catch (error) {
    if (error?.code !== "auth/user-not-found") throw error;
    const created = await auth.createUser({ email, password, emailVerified: true });
    console.log(`• User created (${email}).`);
    return created;
  }
}

try {
  const user = await upsertUser();
  await db.doc(`admins/${user.uid}`).set(
    { email, role: "owner", updatedAt: FieldValue.serverTimestamp() },
    { merge: true },
  );
  console.log(`• Admin access granted (admins/${user.uid}).`);
  console.log("\n✔ Done. Sign in at http://localhost:3001 with ADMIN_EMAIL and ADMIN_PASSWORD.\n");
} catch (error) {
  const code = error?.code ?? error?.errorInfo?.code ?? "";
  if (String(code).includes("configuration-not-found") || String(error?.message).includes("CONFIGURATION_NOT_FOUND")) {
    fail("Firebase Authentication is not set up yet. Firebase Console → Authentication → Get started → enable Email/Password, then run this again.");
  }
  fail(error?.message ?? String(error));
}
