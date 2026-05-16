import { ImageResponse } from "next/og";
import { getCompanyBySlug } from "@/lib/queries/companies";

export const alt = "Company profile on RoboJobs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const company = await getCompanyBySlug(slug);

  const name = company?.name ?? "Robotics Company";
  const description = company?.description ?? "Hiring robotics engineers";
  const hq = company?.headquarters ?? "";
  const categories = company?.categories ?? [];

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

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            height: "100%",
          }}
        >
          {/* Top badge */}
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
              Company Profile
            </div>
          </div>

          {/* Company name + description */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div
              style={{
                color: "#fafafa",
                fontSize: name.length > 30 ? 56 : 70,
                fontWeight: 700,
                lineHeight: 1.1,
                letterSpacing: "-0.02em",
              }}
            >
              {name}
            </div>
            {description && (
              <div
                style={{
                  color: "#a1a1aa",
                  fontSize: "24px",
                  lineHeight: 1.4,
                  maxWidth: "900px",
                }}
              >
                {description.slice(0, 120)}
              </div>
            )}
            {/* Meta chips */}
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              {hq && (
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
                  📍 {hq}
                </div>
              )}
              {categories.slice(0, 2).map((cat) => (
                <div
                  key={cat}
                  style={{
                    background: "#052e16",
                    border: "1px solid #166534",
                    borderRadius: "8px",
                    padding: "8px 16px",
                    color: "#86efac",
                    fontSize: "20px",
                    textTransform: "capitalize",
                  }}
                >
                  {cat.replace(/-/g, " ")}
                </div>
              ))}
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
