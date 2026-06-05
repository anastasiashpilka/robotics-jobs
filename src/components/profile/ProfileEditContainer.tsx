"use client";

import { useState } from "react";
import type { UserProfile } from "@/lib/db/schema";
import ProfileCompleteness from "./ProfileCompleteness";
import ProfileEditForm from "./ProfileEditForm";

export type LiveProfileData = {
  headline: string;
  bio: string;
  location: string;
  githubUrl: string;
  linkedinUrl: string;
  skills: string[];
};

export default function ProfileEditContainer({
  initialData,
}: {
  initialData: UserProfile | null;
}) {
  const [liveData, setLiveData] = useState<LiveProfileData>({
    headline: initialData?.headline ?? "",
    bio: initialData?.bio ?? "",
    location: initialData?.location ?? "",
    githubUrl: initialData?.githubUrl ?? "",
    linkedinUrl: initialData?.linkedinUrl ?? "",
    skills: initialData?.skills ?? [],
  });

  return (
    <>
      <ProfileCompleteness liveData={liveData} />
      <ProfileEditForm initialData={initialData} onDataChange={setLiveData} />
    </>
  );
}
