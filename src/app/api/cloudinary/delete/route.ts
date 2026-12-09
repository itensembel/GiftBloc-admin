import { NextResponse } from "next/server";

import { destroyImage } from "@/lib/server/cloudinary";
import { UnauthorizedError, verifyAdminRequest } from "@/lib/server/verify-admin";

const MAX_IDS_PER_REQUEST = 20;

/**
 * POST /api/cloudinary/delete
 * Body: { publicIds: string[] }
 * Removes images that are no longer referenced by any product, slide or category.
 */
export async function POST(request: Request) {
  try {
    await verifyAdminRequest(request);

    const body = (await request.json().catch(() => ({}))) as { publicIds?: unknown };
    const publicIds = Array.isArray(body.publicIds)
      ? body.publicIds.filter((id): id is string => typeof id === "string" && id.length > 0)
      : [];

    if (publicIds.length === 0 || publicIds.length > MAX_IDS_PER_REQUEST) {
      return NextResponse.json({ error: "Provide between 1 and 20 image IDs." }, { status: 400 });
    }

    const results = await Promise.allSettled(publicIds.map(destroyImage));
    const failed = publicIds.filter((_, index) => results[index].status === "rejected");

    return NextResponse.json({ deleted: publicIds.length - failed.length, failed });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("[api/cloudinary/delete]", error);
    return NextResponse.json({ error: "Could not delete images." }, { status: 500 });
  }
}
