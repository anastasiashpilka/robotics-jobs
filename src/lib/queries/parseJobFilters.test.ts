import { describe, it, expect, vi } from "vitest";

// Mock the DB module so importing jobs.ts doesn't require a real DB connection
vi.mock("@/lib/db", () => ({ db: {} }));

import { parseJobFilters } from "./jobs";

describe("parseJobFilters", () => {
  it("returns defaults for empty params", () => {
    const filters = parseJobFilters({});
    expect(filters.query).toBeUndefined();
    expect(filters.location).toBeUndefined();
    expect(filters.remote).toBeUndefined();
    expect(filters.experienceLevel).toEqual([]);
    expect(filters.employmentType).toEqual([]);
    expect(filters.categories).toEqual([]);
    expect(filters.tags).toEqual([]);
    expect(filters.salaryMin).toBeUndefined();
    expect(filters.companySlug).toBeUndefined();
    expect(filters.page).toBe(1);
  });

  it("parses text query", () => {
    const filters = parseJobFilters({ query: "ros2 engineer" });
    expect(filters.query).toBe("ros2 engineer");
  });

  it("parses location", () => {
    const filters = parseJobFilters({ location: "Boston, MA" });
    expect(filters.location).toBe("Boston, MA");
  });

  it("parses remote=true as boolean true", () => {
    const filters = parseJobFilters({ remote: "true" });
    expect(filters.remote).toBe(true);
  });

  it("does not set remote for values other than 'true'", () => {
    expect(parseJobFilters({ remote: "false" }).remote).toBeUndefined();
    expect(parseJobFilters({ remote: "1" }).remote).toBeUndefined();
    expect(parseJobFilters({}).remote).toBeUndefined();
  });

  it("parses a single experience level as an array", () => {
    const filters = parseJobFilters({ experience: "senior" });
    expect(filters.experienceLevel).toEqual(["senior"]);
  });

  it("parses multiple experience levels from an array param", () => {
    const filters = parseJobFilters({ experience: ["junior", "mid"] });
    expect(filters.experienceLevel).toEqual(["junior", "mid"]);
  });

  it("parses a single employment type as an array", () => {
    const filters = parseJobFilters({ type: "full-time" });
    expect(filters.employmentType).toEqual(["full-time"]);
  });

  it("parses multiple employment types", () => {
    const filters = parseJobFilters({ type: ["full-time", "contract"] });
    expect(filters.employmentType).toEqual(["full-time", "contract"]);
  });

  it("parses a single category as an array", () => {
    const filters = parseJobFilters({ category: "software" });
    expect(filters.categories).toEqual(["software"]);
  });

  it("parses multiple categories", () => {
    const filters = parseJobFilters({ category: ["software", "research"] });
    expect(filters.categories).toEqual(["software", "research"]);
  });

  it("parses tags", () => {
    const filters = parseJobFilters({ tags: ["ROS2", "Python"] });
    expect(filters.tags).toEqual(["ROS2", "Python"]);
  });

  it("parses salaryMin as integer", () => {
    const filters = parseJobFilters({ salaryMin: "80000" });
    expect(filters.salaryMin).toBe(80000);
  });

  it("does not set salaryMin when absent", () => {
    const filters = parseJobFilters({});
    expect(filters.salaryMin).toBeUndefined();
  });

  it("parses companySlug", () => {
    const filters = parseJobFilters({ company: "boston-dynamics" });
    expect(filters.companySlug).toBe("boston-dynamics");
  });

  it("parses page number", () => {
    const filters = parseJobFilters({ page: "3" });
    expect(filters.page).toBe(3);
  });

  it("defaults page to 1 when absent", () => {
    const filters = parseJobFilters({});
    expect(filters.page).toBe(1);
  });

  it("handles combined filters", () => {
    const filters = parseJobFilters({
      query: "slam",
      remote: "true",
      experience: ["senior", "lead"],
      type: "full-time",
      tags: ["ROS2", "C++"],
      salaryMin: "120000",
      page: "2",
    });
    expect(filters.query).toBe("slam");
    expect(filters.remote).toBe(true);
    expect(filters.experienceLevel).toEqual(["senior", "lead"]);
    expect(filters.employmentType).toEqual(["full-time"]);
    expect(filters.tags).toEqual(["ROS2", "C++"]);
    expect(filters.salaryMin).toBe(120000);
    expect(filters.page).toBe(2);
  });
});
