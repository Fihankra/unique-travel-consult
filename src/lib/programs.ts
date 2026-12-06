import { Briefcase, Calculator, ClipboardCheck, Cog, HeartPulse, Laptop, ShieldCheck, Stethoscope, type LucideIcon } from "lucide-react";

// Popular programmes shown on the home page. `subject` and `level` use the eligibility
// check's values, so each card opens the form with those answers already chosen.
export type Program = {
  title: string;
  levelLabel: string;
  subject: string;
  level: string;
  description: string;
  icon: LucideIcon;
};

export const topPrograms: Program[] = [
  {
    title: "MBA",
    levelLabel: "Master's",
    subject: "business",
    level: "postgraduate",
    description: "For graduates with work experience who want to move into management and leadership.",
    icon: Briefcase,
  },
  {
    title: "Computer Science & Data Science",
    levelLabel: "Master's",
    subject: "computing",
    level: "postgraduate",
    description: "Software, data analytics, AI and machine learning, including conversion courses for non-IT graduates.",
    icon: Laptop,
  },
  {
    title: "Public Health & Healthcare Management",
    levelLabel: "Master's",
    subject: "health",
    level: "postgraduate",
    description: "Lead health services, programmes and policy, with options for health and non-health graduates.",
    icon: HeartPulse,
  },
  {
    title: "Nursing",
    levelLabel: "Bachelor's",
    subject: "health",
    level: "undergraduate",
    description: "Train as a nurse with hands-on clinical placements in hospitals and the community.",
    icon: Stethoscope,
  },
  {
    title: "Project Management",
    levelLabel: "Master's",
    subject: "business",
    level: "postgraduate",
    description: "Plan and deliver projects in any industry. Open to graduates from most backgrounds.",
    icon: ClipboardCheck,
  },
  {
    title: "Cyber Security",
    levelLabel: "Master's",
    subject: "computing",
    level: "postgraduate",
    description: "Protect networks, systems and data, with practical labs and industry-recognised skills.",
    icon: ShieldCheck,
  },
  {
    title: "Engineering",
    levelLabel: "Bachelor's & Master's",
    subject: "engineering",
    level: "undergraduate",
    description: "Civil, mechanical, electrical and more, with strong options in Germany, Canada and Australia.",
    icon: Cog,
  },
  {
    title: "Accounting & Finance",
    levelLabel: "Bachelor's & Master's",
    subject: "business",
    level: "undergraduate",
    description: "Build a career in accounting, banking or financial analysis, often with professional accreditation.",
    icon: Calculator,
  },
];
