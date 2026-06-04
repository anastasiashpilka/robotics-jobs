import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getUserProfile, upsertUserProfile } from "@/lib/queries/user-profiles";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const profile = await getUserProfile(session.user.id);
  return NextResponse.json(profile ?? {});
}

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { headline, location, bio, skills, githubUrl, linkedinUrl, isOpenToWork } =
    body as Record<string, unknown>;

  const profile = await upsertUserProfile(session.user.id, {
    headline: typeof headline === "string" ? headline || null : undefined,
    location: typeof location === "string" ? location || null : undefined,
    bio: typeof bio === "string" ? bio || null : undefined,
    skills: Array.isArray(skills) ? (skills as string[]) : undefined,
    githubUrl: typeof githubUrl === "string" ? githubUrl || null : undefined,
    linkedinUrl: typeof linkedinUrl === "string" ? linkedinUrl || null : undefined,
    isOpenToWork: typeof isOpenToWork === "boolean" ? isOpenToWork : undefined,
  });

  return NextResponse.json(profile);
}
