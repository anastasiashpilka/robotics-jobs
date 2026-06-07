import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { GitFork, Link2, MapPin, Pencil, Sparkles, Star, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { auth } from "@/auth";
import { getUserProfile } from "@/lib/queries/user-profiles";
import ProfileCompleteness from "@/components/profile/ProfileCompleteness";

export const metadata: Metadata = {
  title: "My Profile — RoboJobs",
};

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/sign-in?callbackUrl=/profile");
  }

  const profile = await getUserProfile(session.user.id);

  return (
    <div className="mx-auto max-w-2xl px-6 py-8 sm:px-10">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-muted text-2xl font-bold text-muted-foreground">
            {session.user.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={session.user.image}
                alt={session.user.name ?? "Avatar"}
                className="h-16 w-16 rounded-full object-cover"
              />
            ) : (
              (session.user.name?.[0] ?? session.user.email?.[0] ?? "?").toUpperCase()
            )}
          </div>
          <div>
            <h1 className="text-xl font-bold">
              {session.user.name ?? session.user.email}
            </h1>
            {profile?.headline && (
              <p className="text-sm text-muted-foreground">{profile.headline}</p>
            )}
            {profile?.location && (
              <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="h-3 w-3" />
                {profile.location}
              </span>
            )}
          </div>
        </div>
        <Link
          href="/profile/edit"
          className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Pencil className="h-3.5 w-3.5" />
          Edit
        </Link>
      </div>

      {profile && (
        <div className="mt-6">
          <ProfileCompleteness
            liveData={{
              headline: profile.headline ?? "",
              bio: profile.bio ?? "",
              location: profile.location ?? "",
              githubUrl: profile.githubUrl ?? "",
              linkedinUrl: profile.linkedinUrl ?? "",
              skills: profile.skills ?? [],
            }}
          />
        </div>
      )}

      {profile?.isOpenToWork && (
        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
          <span className="h-2 w-2 rounded-full bg-green-500" />
          Open to work
        </div>
      )}

      {profile?.bio && (
        <div className="mt-6">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            About
          </h2>
          <p className="text-sm leading-7 text-foreground">{profile.bio}</p>
        </div>
      )}

      {(profile?.skills?.length ?? 0) > 0 && (
        <div className="mt-6">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Skills
          </h2>
          <div className="flex flex-wrap gap-2">
            {profile!.skills!.map((skill) => (
              <Link key={skill} href={`/jobs?tags=${encodeURIComponent(skill)}`}>
                <Badge
                  variant="secondary"
                  className="cursor-pointer hover:bg-primary/10 hover:text-primary"
                >
                  {skill}
                </Badge>
              </Link>
            ))}
          </div>
        </div>
      )}

      {(profile?.githubUrl || profile?.linkedinUrl) && (
        <div className="mt-6 flex flex-wrap gap-3">
          {profile.githubUrl && (
            <a
              href={profile.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <GitFork className="h-4 w-4" />
              GitHub
            </a>
          )}
          {profile.linkedinUrl && (
            <a
              href={profile.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Link2 className="h-4 w-4" />
              LinkedIn
            </a>
          )}
        </div>
      )}

      {!profile && (
        <div className="mt-8 rounded-2xl border border-dashed border-border bg-muted/30 p-8">
          <div className="mb-4 flex justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
              <Sparkles className="h-7 w-7 text-primary" />
            </div>
          </div>
          <h2 className="mb-2 text-center text-lg font-semibold">Build your robotics profile</h2>
          <p className="mx-auto mb-6 max-w-sm text-center text-sm text-muted-foreground">
            A complete profile unlocks job match scores on every listing, so you see at a glance how well each role fits your skills.
          </p>
          <ul className="mx-auto mb-8 max-w-xs space-y-3">
            <li className="flex items-start gap-3 text-sm">
              <Star className="mt-0.5 h-4 w-4 shrink-0 text-yellow-500" />
              <span><span className="font-medium">Add skills</span> — match scores appear on job cards</span>
            </li>
            <li className="flex items-start gap-3 text-sm">
              <Zap className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" />
              <span><span className="font-medium">Set open-to-work</span> — surface your profile to recruiters</span>
            </li>
            <li className="flex items-start gap-3 text-sm">
              <GitFork className="mt-0.5 h-4 w-4 shrink-0 text-purple-500" />
              <span><span className="font-medium">Link GitHub / LinkedIn</span> — one-click apply on supported boards</span>
            </li>
          </ul>
          <div className="flex justify-center">
            <Link
              href="/profile/edit"
              className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"
            >
              Complete your profile →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
