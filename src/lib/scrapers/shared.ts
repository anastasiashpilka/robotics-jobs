import slugify from "slugify";

const ROBOTICS_KEYWORDS = [
  "robot", "robotics", "ros", "slam", "lidar", "autonomous", "autonomy",
  "self-driving", "perception", "localization", "mapping", "path planning",
  "motion planning", "control systems", "embedded", "firmware", "actuator",
  "mechatronics", "manipulation", "locomotion", "computer vision", "sensor fusion",
  "simulation", "gazebo", "mujoco", "isaac", "automation", "cobot",
];

export function isRoboticsJob(title: string): boolean {
  const t = title.toLowerCase();
  return ROBOTICS_KEYWORDS.some((kw) => t.includes(kw));
}

export function makeJobSlug(title: string, company: string): string {
  return `${slugify(title, { lower: true, strict: true })}-at-${slugify(company, { lower: true, strict: true })}-${Math.random().toString(36).slice(2, 7)}`;
}

export function inferExperienceLevel(title: string): string {
  const t = title.toLowerCase();
  if (t.includes("intern")) return "intern";
  if (t.includes("junior") || t.includes("jr.") || t.includes("entry level")) return "junior";
  if (t.includes("staff")) return "staff";
  if (t.includes("principal") || t.includes("lead ") || t.includes(" lead")) return "lead";
  if (t.includes("senior") || t.includes("sr.")) return "senior";
  return "mid";
}

export function inferEmploymentType(raw?: string): string {
  if (!raw) return "full-time";
  const r = raw.toLowerCase();
  if (r.includes("intern")) return "internship";
  if (r.includes("part")) return "part-time";
  if (r.includes("contract")) return "contract";
  return "full-time";
}

const TAG_PATTERNS: [RegExp, string][] = [
  [/\bros\s*2\b/i, "ROS2"],
  [/\bros\b/i, "ROS1"],
  [/\bc\+\+/i, "C++"],
  [/\bpython\b/i, "Python"],
  [/computer vision/i, "Computer Vision"],
  [/\bslam\b/i, "SLAM"],
  [/motion planning/i, "Motion Planning"],
  [/path planning/i, "Path Planning"],
  [/machine learning/i, "Machine Learning"],
  [/deep learning/i, "Machine Learning"],
  [/embedded/i, "Embedded Systems"],
  [/sensor fusion/i, "Sensor Fusion"],
  [/\bpytorch\b/i, "PyTorch"],
  [/\btensorflow\b/i, "TensorFlow"],
  [/\bcuda\b/i, "CUDA"],
  [/\bdocker\b/i, "Docker"],
  [/kubernetes/i, "Kubernetes"],
  [/\blinux\b/i, "Linux"],
  [/\bmatlab\b/i, "MATLAB"],
  [/\bopencv\b/i, "OpenCV"],
  [/reinforcement learning/i, "Reinforcement Learning"],
  [/simulation/i, "Simulation"],
  [/\bgazebo\b/i, "Gazebo"],
  [/\bmujoco\b/i, "MuJoCo"],
  [/isaac sim/i, "Isaac Sim"],
  [/\blidar\b/i, "LiDAR"],
  [/\bjax\b/i, "JAX"],
  [/\btypescript\b/i, "TypeScript"],
  [/\breact\b/i, "React"],
  [/\baws\b|\bamazon web/i, "AWS"],
  [/\bgcp\b|\bgoogle cloud/i, "GCP"],
  [/\bfpga\b/i, "FPGA"],
  [/control system/i, "Control Systems"],
  [/real.time/i, "Real-time"],
];

export function inferTags(title: string, description: string): string[] {
  const text = `${title} ${description}`;
  const seen = new Set<string>();
  const result: string[] = [];
  for (const [re, tag] of TAG_PATTERNS) {
    if (re.test(text) && !seen.has(tag)) {
      seen.add(tag);
      result.push(tag);
    }
  }
  return result;
}

export function inferCategories(title: string): string[] {
  const t = title.toLowerCase();
  const cats = new Set<string>();
  if (/software|engineer|developer|programmer|swe|sde/.test(t)) cats.add("software");
  if (/hardware|mechanical|electrical|pcb|circuit|actuator|mech/.test(t)) cats.add("hardware");
  if (/research|scientist|phd|researcher/.test(t)) cats.add("research");
  if (/ux|ui|design|designer/.test(t)) cats.add("design");
  if (/product manager|pm|operations|recruiter|hr|finance|legal|business/.test(t)) cats.add("operations");
  if (cats.size === 0) cats.add("software");
  return Array.from(cats);
}

export function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}
