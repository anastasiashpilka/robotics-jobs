import { NextResponse } from "next/server";
import { incrementJobViews } from "@/lib/queries/jobs";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await incrementJobViews(id);
  } catch {
    // fire-and-forget — never propagate errors to the client
  }
  return NextResponse.json({ ok: true });
}
