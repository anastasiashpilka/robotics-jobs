export type ExperienceLevel =
  | "intern"
  | "junior"
  | "mid"
  | "senior"
  | "lead"
  | "staff";

export type EmploymentType =
  | "full-time"
  | "part-time"
  | "contract"
  | "internship";

export type JobCategory =
  | "software"
  | "hardware"
  | "research"
  | "operations"
  | "design";

export type CompanyCategory =
  | "autonomous-vehicles"
  | "industrial"
  | "medical"
  | "humanoid"
  | "drone"
  | "consumer"
  | "logistics"
  | "defense";

export type JobFilters = {
  query?: string;
  location?: string;
  remote?: boolean;
  experienceLevel?: ExperienceLevel[];
  employmentType?: EmploymentType[];
  categories?: JobCategory[];
  tags?: string[];
  salaryMin?: number;
  companySlug?: string;
  page?: number;
};

export const POPULAR_TAGS = [
  "ROS2",
  "ROS1",
  "C++",
  "Python",
  "Computer Vision",
  "SLAM",
  "Motion Planning",
  "Machine Learning",
  "Embedded Systems",
  "Sensor Fusion",
  "Path Planning",
  "Simulation",
  "Gazebo",
  "PyTorch",
  "CUDA",
  "Docker",
  "Kubernetes",
  "Linux",
  "MATLAB",
  "OpenCV",
] as const;

export const EXPERIENCE_LEVELS: { value: ExperienceLevel; label: string }[] = [
  { value: "intern", label: "Intern" },
  { value: "junior", label: "Junior" },
  { value: "mid", label: "Mid-level" },
  { value: "senior", label: "Senior" },
  { value: "lead", label: "Lead" },
  { value: "staff", label: "Staff" },
];

export const EMPLOYMENT_TYPES: { value: EmploymentType; label: string }[] = [
  { value: "full-time", label: "Full-time" },
  { value: "part-time", label: "Part-time" },
  { value: "contract", label: "Contract" },
  { value: "internship", label: "Internship" },
];

export const JOB_CATEGORIES: { value: JobCategory; label: string; icon: string }[] = [
  { value: "software", label: "Software Engineering", icon: "💻" },
  { value: "hardware", label: "Hardware / Mechanical", icon: "⚙️" },
  { value: "research", label: "Research & Science", icon: "🔬" },
  { value: "operations", label: "Operations & PM", icon: "📊" },
  { value: "design", label: "Design & UX", icon: "🎨" },
];

export const COMPANY_CATEGORIES: {
  value: CompanyCategory;
  label: string;
}[] = [
  { value: "autonomous-vehicles", label: "Autonomous Vehicles" },
  { value: "industrial", label: "Industrial Automation" },
  { value: "humanoid", label: "Humanoid Robots" },
  { value: "medical", label: "Medical Robotics" },
  { value: "drone", label: "Drones & UAV" },
  { value: "consumer", label: "Consumer Robots" },
  { value: "logistics", label: "Logistics & Warehouse" },
  { value: "defense", label: "Defense & Security" },
];

export const APPLICATION_STATUSES = ["applied", "interviewing", "offer", "rejected", "withdrawn"] as const;
export type ApplicationStatus = typeof APPLICATION_STATUSES[number];

export type ApplicationWithJob = {
  application: {
    id: string;
    userId: string;
    jobId: string;
    status: string;
    notes: string | null;
    followUpDate: Date | null;
    appliedAt: Date | null;
    updatedAt: Date | null;
  };
  job: { id: string; slug: string; title: string; location: string | null; isRemote: boolean | null };
  company: { id: string; name: string; slug: string; logoUrl: string | null } | null;
};

export const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  UAH: "₴",
  CAD: "CA$",
  AUD: "A$",
  JPY: "¥",
  CHF: "CHF",
};
