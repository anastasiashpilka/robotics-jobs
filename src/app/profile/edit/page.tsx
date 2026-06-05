import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getUserProfile } from "@/lib/queries/user-profiles";
import ProfileEditContainer from "@/components/profile/ProfileEditContainer";

export const metadata: Metadata = {
  title: "Edit Profile — RoboJobs",
  description: "Update your jobseeker profile.",
};

export default async function ProfileEditPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/sign-in?callbackUrl=/profile/edit");
  }

  const profile = await getUserProfile(session.user.id);

  return (
    <div className="mx-auto max-w-2xl px-6 py-8 sm:px-10">
      <h1 className="mb-6 text-xl font-semibold">Edit Profile</h1>
      <ProfileEditContainer initialData={profile} />
    </div>
  );
}
