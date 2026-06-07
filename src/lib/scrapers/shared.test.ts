import { describe, it, expect } from "vitest";
import {
  isRoboticsJob,
  makeJobSlug,
  inferExperienceLevel,
  inferEmploymentType,
  inferTags,
  inferCategories,
  stripHtml,
} from "./shared";

describe("isRoboticsJob", () => {
  it("matches robotics keywords", () => {
    expect(isRoboticsJob("Robotics Software Engineer")).toBe(true);
    expect(isRoboticsJob("ROS2 Developer")).toBe(true);
    expect(isRoboticsJob("SLAM Engineer")).toBe(true);
    expect(isRoboticsJob("Autonomous Driving Engineer")).toBe(true);
    expect(isRoboticsJob("Computer Vision Researcher")).toBe(true);
    expect(isRoboticsJob("Firmware Engineer for actuator systems")).toBe(true);
    expect(isRoboticsJob("Gazebo Simulation Engineer")).toBe(true);
    expect(isRoboticsJob("Mechatronics Engineer")).toBe(true);
  });

  it("rejects non-robotics titles", () => {
    expect(isRoboticsJob("Frontend React Developer")).toBe(false);
    expect(isRoboticsJob("Marketing Manager")).toBe(false);
    expect(isRoboticsJob("UX Designer")).toBe(false);
    expect(isRoboticsJob("Financial Analyst")).toBe(false);
  });

  it("is case-insensitive", () => {
    expect(isRoboticsJob("ROBOTICS ENGINEER")).toBe(true);
    expect(isRoboticsJob("Ros Developer")).toBe(true);
    expect(isRoboticsJob("Self-Driving Car Engineer")).toBe(true);
  });
});

describe("makeJobSlug", () => {
  it("produces a slug with title, company, and random suffix", () => {
    const slug = makeJobSlug("Robotics Engineer", "Boston Dynamics");
    expect(slug).toMatch(/^robotics-engineer-at-boston-dynamics-[a-z0-9]{5}$/);
  });

  it("lowercases and removes special chars", () => {
    const slug = makeJobSlug("Senior C++ Developer", "Fig.AI");
    expect(slug).toMatch(/^senior-c-developer-at-figai-/);
  });

  it("generates different slugs on repeated calls", () => {
    const a = makeJobSlug("Engineer", "Acme");
    const b = makeJobSlug("Engineer", "Acme");
    expect(a).not.toBe(b);
  });
});

describe("inferExperienceLevel", () => {
  it("detects intern", () => {
    expect(inferExperienceLevel("Software Engineering Intern")).toBe("intern");
    expect(inferExperienceLevel("INTERN - Robotics")).toBe("intern");
  });

  it("detects junior", () => {
    expect(inferExperienceLevel("Junior Software Engineer")).toBe("junior");
    expect(inferExperienceLevel("Jr. Developer")).toBe("junior");
    expect(inferExperienceLevel("Entry Level Robotics Engineer")).toBe("junior");
  });

  it("detects staff", () => {
    expect(inferExperienceLevel("Staff Engineer, Autonomy")).toBe("staff");
  });

  it("detects lead", () => {
    expect(inferExperienceLevel("Principal Engineer")).toBe("lead");
    expect(inferExperienceLevel("Tech Lead, Robotics")).toBe("lead");
    expect(inferExperienceLevel("Engineering Lead")).toBe("lead");
  });

  it("detects senior", () => {
    expect(inferExperienceLevel("Senior Software Engineer")).toBe("senior");
    expect(inferExperienceLevel("Sr. Robotics Engineer")).toBe("senior");
  });

  it("falls back to mid for ambiguous titles", () => {
    expect(inferExperienceLevel("Software Engineer")).toBe("mid");
    expect(inferExperienceLevel("Computer Vision Engineer")).toBe("mid");
    expect(inferExperienceLevel("Product Manager")).toBe("mid");
  });
});

describe("inferEmploymentType", () => {
  it("returns full-time by default", () => {
    expect(inferEmploymentType()).toBe("full-time");
    expect(inferEmploymentType(undefined)).toBe("full-time");
    expect(inferEmploymentType("")).toBe("full-time");
  });

  it("detects internship", () => {
    expect(inferEmploymentType("Internship")).toBe("internship");
    expect(inferEmploymentType("INTERNSHIP")).toBe("internship");
  });

  it("detects part-time", () => {
    expect(inferEmploymentType("Part-Time")).toBe("part-time");
    expect(inferEmploymentType("part time")).toBe("part-time");
  });

  it("detects contract", () => {
    expect(inferEmploymentType("Contract")).toBe("contract");
    expect(inferEmploymentType("CONTRACT ROLE")).toBe("contract");
  });

  it("returns full-time for unrecognized strings", () => {
    expect(inferEmploymentType("Permanent")).toBe("full-time");
    expect(inferEmploymentType("Full Time")).toBe("full-time");
  });
});

describe("inferTags", () => {
  it("detects ROS2 when text contains ROS2", () => {
    const tags = inferTags("ROS2 Developer", "Experience with ROS2 required");
    expect(tags).toContain("ROS2");
  });

  it("detects ROS1 when only ROS is mentioned (no ROS2)", () => {
    const tags = inferTags("ROS Engineer", "Must know ROS navigation stack");
    expect(tags).toContain("ROS1");
    expect(tags).not.toContain("ROS2");
  });

  it("detects common robotics tags", () => {
    const text = "SLAM, C++, Python, Computer Vision, Sensor Fusion engineer";
    const tags = inferTags(text, "Machine Learning and PyTorch experience");
    expect(tags).toContain("C++");
    expect(tags).toContain("Python");
    expect(tags).toContain("SLAM");
    expect(tags).toContain("Computer Vision");
    expect(tags).toContain("Sensor Fusion");
    expect(tags).toContain("Machine Learning");
    expect(tags).toContain("PyTorch");
  });

  it("detects deep learning as Machine Learning", () => {
    const tags = inferTags("ML Engineer", "Deep learning experience required");
    expect(tags).toContain("Machine Learning");
  });

  it("detects motion and path planning", () => {
    const tags = inferTags("", "Experience with motion planning and path planning algorithms");
    expect(tags).toContain("Motion Planning");
    expect(tags).toContain("Path Planning");
  });

  it("deduplicates tags", () => {
    const tags = inferTags("Python Developer", "Python and Python scripting");
    const pyCount = tags.filter((t) => t === "Python").length;
    expect(pyCount).toBe(1);
  });

  it("detects simulation tools", () => {
    const tags = inferTags("", "Gazebo, MuJoCo, and Isaac Sim experience preferred");
    expect(tags).toContain("Gazebo");
    expect(tags).toContain("MuJoCo");
    expect(tags).toContain("Isaac Sim");
  });

  it("returns empty array for irrelevant text", () => {
    const tags = inferTags("Marketing Manager", "Manage social media campaigns");
    expect(tags).toHaveLength(0);
  });
});

describe("inferCategories", () => {
  it("classifies software roles", () => {
    expect(inferCategories("Software Engineer")).toContain("software");
    expect(inferCategories("Senior Developer")).toContain("software");
    expect(inferCategories("SWE Intern")).toContain("software");
  });

  it("classifies hardware roles", () => {
    expect(inferCategories("Mechanical Engineer")).toContain("hardware");
    expect(inferCategories("Electrical Engineer")).toContain("hardware");
    expect(inferCategories("PCB Designer")).toContain("hardware");
  });

  it("classifies research roles", () => {
    expect(inferCategories("Research Scientist")).toContain("research");
    expect(inferCategories("PhD Researcher in Robotics")).toContain("research");
  });

  it("classifies design roles", () => {
    expect(inferCategories("UX Designer")).toContain("design");
    expect(inferCategories("UI Engineer")).toContain("design");
  });

  it("classifies operations roles", () => {
    expect(inferCategories("Product Manager")).toContain("operations");
    expect(inferCategories("Recruiter")).toContain("operations");
    expect(inferCategories("Finance Manager")).toContain("operations");
  });

  it("falls back to software for unrecognized titles", () => {
    expect(inferCategories("Some Unknown Title")).toContain("software");
  });

  it("can return multiple categories for hybrid roles", () => {
    const cats = inferCategories("Software Engineer - Research Scientist");
    expect(cats).toContain("software");
    expect(cats).toContain("research");
  });
});

describe("stripHtml", () => {
  it("removes HTML tags", () => {
    expect(stripHtml("<p>Hello <b>world</b></p>")).toBe("Hello world");
  });

  it("collapses multiple whitespace", () => {
    expect(stripHtml("<p>  foo   </p>  <p>bar</p>")).toBe("foo bar");
  });

  it("handles empty string", () => {
    expect(stripHtml("")).toBe("");
  });

  it("handles text with no HTML", () => {
    expect(stripHtml("plain text")).toBe("plain text");
  });

  it("removes self-closing tags", () => {
    expect(stripHtml("line1<br/>line2")).toBe("line1 line2");
  });

  it("handles nested tags", () => {
    expect(stripHtml("<div><ul><li>item</li></ul></div>")).toBe("item");
  });
});
