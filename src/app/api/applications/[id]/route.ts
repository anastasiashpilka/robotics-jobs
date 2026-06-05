import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { updateApplication, deleteApplication } from "@/lib/queries/job-applications";
import type { ApplicationStatus } from "@/lib/queries/job-applications";
import { APPLICATION_STATUSES } from "@/lib/queries/job-applications";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();
  const { status, notes, followUpDate, note } = body as Record<string, unknown>;

  if (status !== undefined && !APPLICATION_STATUSES.includes(status as ApplicationStatus))
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });

  const updated = await updateApplication(id, session.user.id, {
    status: status as ApplicationStatus | undefined,
    notes: typeof notes === "string" ? notes : undefined,
    followUpDate:
      followUpDate === null
        ? null
        : typeof followUpDate === "string"
        ? new Date(followUpDate)
        : undefined,
    note: typeof note === "string" ? note : undefined,
  });

  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(updated);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const deleted = await deleteApplication(id, session.user.id);
  if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}
