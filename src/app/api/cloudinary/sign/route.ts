import { NextResponse } from "next/server";

import { createUploadSignature, isAllowedFolder } from "@/lib/server/cloudinary";
import { UnauthorizedError, verifyAdminRequest } from "@/lib/server/verify-admin";

/**
 * POST /api/cloudinary/sign
 * Body: { folder: "products" | "slides" | "categories" | "clients" }
 * Returns a signature that lets the browser upload one image directly to Cloudinary.
 */
export async function POST(request: Request) {
  try {
    await verifyAdminRequest(request);

    const body = (await request.json().catch(() => ({}))) as { folder?: unknown };
    if (!isAllowedFolder(body.folder)) {
      return NextResponse.json({ error: "Invalid upload folder." }, { status: 400 });
    }

    return NextResponse.json(createUploadSignature(body.folder));
  } catch (error) {
    return errorResponse(error);
  }
}

function errorResponse(error: unknown) {
  if (error instanceof UnauthorizedError) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }
  console.error("[api/cloudinary/sign]", error);
  return NextResponse.json({ error: "Could not prepare the upload." }, { status: 500 });
}
