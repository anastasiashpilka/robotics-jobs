import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getUserApplications, createApplication } from "@/lib/queries/job-applications";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const applications = await getUserApplications(session.user.id);
  return NextResponse.json(applications);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { jobId, notes, followUpDate } = body as Record<string, unknown>;

  if (typeof jobId !== "string" || !jobId)
    return NextResponse.json({ error: "jobId required" }, { status: 400 });

  const application = await createApplication(session.user.id, jobId, {
    notes: typeof notes === "string" ? notes : undefined,
    followUpDate: typeof followUpDate === "string" ? new Date(followUpDate) : undefined,
  });
  return NextResponse.json(application, { status: 201 });
}
