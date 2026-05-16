import { ImageResponse } from "next/og";
import { getJobBySlug } from "@/lib/queries/jobs";

export const alt = "Job listing on RoboJobs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getJobBySlug(slug);

  const jobTitle = data?.job.title ?? "Robotics Engineer";
  const companyName = data?.company?.name ?? "RoboJobs";
  const location = data?.job.location ?? "";
  const isRemote = data?.job.isRemote ?? false;
  const level = data?.job.experienceLevel ?? "";
  const salary =
    data?.job.salaryMin || data?.job.salaryMax
      ? [
          data?.job.salaryMin
            ? `$${Math.round(data.job.salaryMin / 1000)}k`
            : null,
          data?.job.salaryMax
            ? `$${Math.round(data.job.salaryMax / 1000)}k`
            : null,
        ]
          .filter(Boolean)
          .join(" – ")
      : null;

  return new ImageResponse(
    (
      <div
        style={{
          background: "#09090b",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "64px",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Emerald top accent bar */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "5px",
            background: "#059669",
          }}
        />

        {/* Body */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            height: "100%",
          }}
        >
          {/* Company name */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                background: "#18181b",
                border: "1px solid #27272a",
                borderRadius: "10px",
                padding: "8px 18px",
                color: "#a1a1aa",
                fontSize: "22px",
                fontWeight: 500,
              }}
            >
              {companyName}
            </div>
          </div>

          {/* Job title */}
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div
              style={{
                color: "#fafafa",
                fontSize: jobTitle.length > 40 ? 48 : 60,
                fontWeight: 700,
                lineHeight: 1.1,
                letterSpacing: "-0.02em",
              }}
            >
              {jobTitle}
            </div>

            {/* Meta chips */}
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              {location && (
                <div
                  style={{
                    background: "#18181b",
                    border: "1px solid #27272a",
                    borderRadius: "8px",
                    padding: "8px 16px",
                    color: "#d4d4d8",
                    fontSize: "20px",
                  }}
                >
                  📍 {location}
                </div>
              )}
              {isRemote && (
                <div
                  style={{
                    background: "#052e16",
                    border: "1px solid #166534",
                    borderRadius: "8px",
                    padding: "8px 16px",
                    color: "#86efac",
                    fontSize: "20px",
                  }}
                >
                  🌐 Remote
                </div>
              )}
              {level && (
                <div
                  style={{
                    background: "#18181b",
                    border: "1px solid #27272a",
                    borderRadius: "8px",
                    padding: "8px 16px",
                    color: "#d4d4d8",
                    fontSize: "20px",
                    textTransform: "capitalize",
                  }}
                >
                  {level}
                </div>
              )}
              {salary && (
                <div
                  style={{
                    background: "#052e16",
                    border: "1px solid #166534",
                    borderRadius: "8px",
                    padding: "8px 16px",
                    color: "#86efac",
                    fontSize: "20px",
                  }}
                >
                  {salary}
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                color: "#059669",
                fontSize: "30px",
                fontWeight: 700,
                letterSpacing: "-0.01em",
              }}
            >
              robojobs
            </div>
            <div style={{ color: "#52525b", fontSize: "18px" }}>
              Robotics Industry Job Board
            </div>
          </div>
        </div>
      </div>
    ),
    size
  );
}
