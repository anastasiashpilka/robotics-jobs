import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { generateWithFallback } from "@/lib/gemini";
import { db } from "@/lib/db";
import { jobs, companies } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { getUserProfile } from "@/lib/queries/user-profiles";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { jobId, type, currentContent, instruction } = (await req.json()) as {
    jobId: string;
    type: "cover-letter" | "interview-questions" | "refine-cover-letter";
    currentContent?: string;
    instruction?: string;
  };

  if (!jobId || !["cover-letter", "interview-questions", "refine-cover-letter"].includes(type)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (type === "refine-cover-letter" && (!currentContent || !instruction)) {
    return NextResponse.json({ error: "Missing content or instruction" }, { status: 400 });
  }

  const rows = await db
    .select({ job: jobs, company: companies })
    .from(jobs)
    .leftJoin(companies, eq(jobs.companyId, companies.id))
    .where(and(eq(jobs.id, jobId), eq(jobs.isActive, true)))
    .limit(1);

  const data = rows[0];
  if (!data) return NextResponse.json({ error: "Job not found" }, { status: 404 });

  const { job, company } = data;
  const profile = await getUserProfile(session.user.id);

  const plainDescription = (job.description ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 2000);

  const userName = session.user.name ?? "the applicant";
  const userSkills = profile?.skills?.join(", ") ?? "not specified";
  const userHeadline = profile?.headline ?? "";
  const userBio = profile?.bio ?? "";

  let prompt = "";

  if (type === "refine-cover-letter") {
    prompt = `You are a professional cover letter editor specialising in robotics and engineering roles.

Role: ${job.title} at ${company?.name ?? "the company"}

Current letter:
${currentContent}

Edit instruction: "${instruction}"

Apply this change precisely. Preserve everything else. Output only the refined letter body — no subject line, no date, no address headers.`;
  } else if (type === "cover-letter") {
    prompt = `You are a professional cover letter writer specializing in robotics and engineering roles.

Write a concise, compelling cover letter for the following job application.

Applicant:
- Name: ${userName}
- Title: ${userHeadline}
- Skills: ${userSkills}
- About: ${userBio}

Job:
- Title: ${job.title}
- Company: ${company?.name ?? "the company"}
- Location: ${job.location ?? ""}${job.isRemote ? " (Remote)" : ""}
- Required skills: ${(job.tags ?? []).join(", ")}
- Description: ${plainDescription}

Write a professional cover letter (3-4 paragraphs). Be specific, reference the company and role directly. Do not use generic phrases like "I am writing to express my interest". Output only the letter body text, no subject line, no date, no address headers.`;
  } else {
    prompt = `You are a senior robotics engineering interviewer.

Generate exactly 5 interview questions for this role. Mix technical and behavioral questions. Be specific to the technologies and role described.

Job:
- Title: ${job.title}
- Company: ${company?.name ?? "the company"}
- Required skills: ${(job.tags ?? []).join(", ")}
- Description: ${plainDescription}

Return ONLY a valid JSON array. No markdown, no explanation, just the JSON:
[
  { "question": "...", "type": "technical", "tip": "one sentence on what the interviewer looks for" },
  { "question": "...", "type": "behavioral", "tip": "..." },
  { "question": "...", "type": "technical", "tip": "..." },
  { "question": "...", "type": "technical", "tip": "..." },
  { "question": "...", "type": "behavioral", "tip": "..." }
]`;
  }

  try {
    const text = await generateWithFallback(prompt);

    if (type === "interview-questions") {
      try {
        const jsonMatch = text.match(/\[[\s\S]*\]/);
        const questions = JSON.parse(jsonMatch?.[0] ?? "[]");
        return NextResponse.json({ questions });
      } catch {
        return NextResponse.json({ error: "Failed to parse questions" }, { status: 500 });
      }
    }

    return NextResponse.json({ content: text });
  } catch (err) {
    console.error("Gemini error:", err);
    return NextResponse.json({ error: "AI generation failed" }, { status: 500 });
  }
}
