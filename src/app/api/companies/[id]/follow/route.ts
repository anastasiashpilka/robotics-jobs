import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { followCompany, unfollowCompany, isFollowingCompany } from "@/lib/queries/company-follows";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ following: false });
  const { id } = await params;
  const following = await isFollowingCompany(session.user.id, id);
  return NextResponse.json({ following });
}

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await followCompany(session.user.id, id);
  return NextResponse.json({ following: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await unfollowCompany(session.user.id, id);
  return NextResponse.json({ following: false });
}
