import { describe, it, expect } from "vitest";

// Salary median calculation extracted from getSalaryBenchmark
function calcSalaryStats(rows: { salaryMin: number | null; salaryMax: number | null }[]) {
  if (rows.length === 0) return { median: null, min: null, max: null, count: 0 };

  const mids = rows
    .map((r) => {
      if (r.salaryMin && r.salaryMax) return Math.round((r.salaryMin + r.salaryMax) / 2);
      return r.salaryMax ?? r.salaryMin ?? 0;
    })
    .filter(Boolean)
    .sort((a, b) => a - b);

  if (mids.length === 0) return { median: null, min: null, max: null, count: 0 };

  const mid = Math.floor(mids.length / 2);
  const median =
    mids.length % 2 === 0
      ? Math.round((mids[mid - 1] + mids[mid]) / 2)
      : mids[mid];

  return {
    median,
    min: mids[0] ?? null,
    max: mids[mids.length - 1] ?? null,
    count: mids.length,
  };
}

// Alert email validation regex (from src/app/api/alerts/route.ts)
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function isValidEmail(email: string) {
  return EMAIL_RE.test(email);
}

// Alert filter JSON parsing (from src/app/api/alerts/send/route.ts)
function parseAlertFilters(raw: string) {
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

describe("salary benchmark calculation", () => {
  it("returns nulls for empty input", () => {
    expect(calcSalaryStats([])).toEqual({ median: null, min: null, max: null, count: 0 });
  });

  it("computes median of a single entry with both min and max", () => {
    const result = calcSalaryStats([{ salaryMin: 80000, salaryMax: 120000 }]);
    expect(result.median).toBe(100000);
    expect(result.min).toBe(100000);
    expect(result.max).toBe(100000);
    expect(result.count).toBe(1);
  });

  it("computes median of odd-length array", () => {
    const result = calcSalaryStats([
      { salaryMin: 60000, salaryMax: 80000 },  // mid = 70000
      { salaryMin: 90000, salaryMax: 110000 }, // mid = 100000
      { salaryMin: 120000, salaryMax: 140000 },// mid = 130000
    ]);
    expect(result.median).toBe(100000);
    expect(result.min).toBe(70000);
    expect(result.max).toBe(130000);
  });

  it("averages the two middle values for even-length array", () => {
    const result = calcSalaryStats([
      { salaryMin: 60000, salaryMax: 80000 },  // 70000
      { salaryMin: 80000, salaryMax: 100000 }, // 90000
      { salaryMin: 100000, salaryMax: 120000 },// 110000
      { salaryMin: 120000, salaryMax: 160000 },// 140000
    ]);
    expect(result.median).toBe(100000); // (90000 + 110000) / 2
    expect(result.count).toBe(4);
  });

  it("uses salaryMax when salaryMin is null", () => {
    const result = calcSalaryStats([{ salaryMin: null, salaryMax: 100000 }]);
    expect(result.median).toBe(100000);
  });

  it("uses salaryMin when salaryMax is null", () => {
    const result = calcSalaryStats([{ salaryMin: 80000, salaryMax: null }]);
    expect(result.median).toBe(80000);
  });
});

describe("email validation", () => {
  it("accepts valid email addresses", () => {
    expect(isValidEmail("user@example.com")).toBe(true);
    expect(isValidEmail("user.name+tag@domain.co.uk")).toBe(true);
    expect(isValidEmail("test@sub.domain.org")).toBe(true);
  });

  it("rejects invalid email addresses", () => {
    expect(isValidEmail("not-an-email")).toBe(false);
    expect(isValidEmail("missing@tld")).toBe(false);
    expect(isValidEmail("@nodomain.com")).toBe(false);
    expect(isValidEmail("spaces in@email.com")).toBe(false);
    expect(isValidEmail("")).toBe(false);
  });
});

describe("parseAlertFilters", () => {
  it("parses valid JSON filters", () => {
    const result = parseAlertFilters(
      JSON.stringify({ remote: true, tags: ["ROS2", "Python"], experienceLevel: ["senior"] })
    );
    expect(result.remote).toBe(true);
    expect(result.tags).toEqual(["ROS2", "Python"]);
    expect(result.experienceLevel).toEqual(["senior"]);
  });

  it("returns empty object for invalid JSON", () => {
    expect(parseAlertFilters("not-json")).toEqual({});
    expect(parseAlertFilters("{broken")).toEqual({});
    expect(parseAlertFilters("")).toEqual({});
  });

  it("returns empty object for empty filters", () => {
    expect(parseAlertFilters("{}")).toEqual({});
  });

  it("returns query filter", () => {
    const result = parseAlertFilters(JSON.stringify({ query: "slam engineer" }));
    expect(result.query).toBe("slam engineer");
  });
});
