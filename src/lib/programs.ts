import {
  Briefcase,
  Calculator,
  ClipboardCheck,
  Cog,
  FlaskConical,
  GraduationCap,
  HeartPulse,
  Landmark,
  Laptop,
  Palette,
  Plane,
  Scale,
  ShieldCheck,
  Stethoscope,
  Users,
  type LucideIcon,
} from "lucide-react";

// Icons staff can pick for a programme card.
export const programIcons = {
  graduation: { label: "Graduation cap", icon: GraduationCap },
  briefcase: { label: "Briefcase", icon: Briefcase },
  laptop: { label: "Laptop", icon: Laptop },
  heart: { label: "Heart", icon: HeartPulse },
  stethoscope: { label: "Stethoscope", icon: Stethoscope },
  clipboard: { label: "Clipboard", icon: ClipboardCheck },
  shield: { label: "Shield", icon: ShieldCheck },
  cog: { label: "Cog", icon: Cog },
  calculator: { label: "Calculator", icon: Calculator },
  science: { label: "Flask", icon: FlaskConical },
  law: { label: "Scales", icon: Scale },
  arts: { label: "Palette", icon: Palette },
  people: { label: "People", icon: Users },
  building: { label: "Building", icon: Landmark },
  travel: { label: "Plane", icon: Plane },
} satisfies Record<string, { label: string; icon: LucideIcon }>;

export type ProgramIcon = keyof typeof programIcons;
export const isProgramIcon = (v: string): v is ProgramIcon => v in programIcons;
export const programIcon = (v: string): LucideIcon =>
  (isProgramIcon(v) ? programIcons[v] : programIcons.graduation).icon;

// Popular programmes shown on the home page. `subject` and `level` use the eligibility
// check's values, so each card opens the form with those answers already chosen.
export type Program = {
  id: string;
  title: string;
  levelLabel: string;
  subject: string;
  level: string;
  description: string;
  icon: string;
};

// Shown only when the database is unavailable; the live list is managed at /admin/content/programmes.
export const fallbackPrograms: Program[] = [
  {
    id: "",
    title: "MBA",
    levelLabel: "Master's",
    subject: "business",
    level: "postgraduate",
    description:
      "For graduates with work experience who want to move into management and leadership.",
    icon: "briefcase",
  },
  {
    id: "",
    title: "Computer Science & Data Science",
    levelLabel: "Master's",
    subject: "computing",
    level: "postgraduate",
    description:
      "Software, data analytics, AI and machine learning, including conversion courses for non-IT graduates.",
    icon: "laptop",
  },
  {
    id: "",
    title: "Public Health & Healthcare Management",
    levelLabel: "Master's",
    subject: "health",
    level: "postgraduate",
    description:
      "Lead health services, programmes and policy, with options for health and non-health graduates.",
    icon: "heart",
  },
  {
    id: "",
    title: "Nursing",
    levelLabel: "Bachelor's",
    subject: "health",
    level: "undergraduate",
    description:
      "Train as a nurse with hands-on clinical placements in hospitals and the community.",
    icon: "stethoscope",
  },
  {
    id: "",
    title: "Project Management",
    levelLabel: "Master's",
    subject: "business",
    level: "postgraduate",
    description:
      "Plan and deliver projects in any industry. Open to graduates from most backgrounds.",
    icon: "clipboard",
  },
  {
    id: "",
    title: "Cyber Security",
    levelLabel: "Master's",
    subject: "computing",
    level: "postgraduate",
    description:
      "Protect networks, systems and data, with practical labs and industry-recognised skills.",
    icon: "shield",
  },
  {
    id: "",
    title: "Engineering",
    levelLabel: "Bachelor's & Master's",
    subject: "engineering",
    level: "undergraduate",
    description:
      "Civil, mechanical, electrical and more, with strong options in Germany, Canada and Australia.",
    icon: "cog",
  },
  {
    id: "",
    title: "Accounting & Finance",
    levelLabel: "Bachelor's & Master's",
    subject: "business",
    level: "undergraduate",
    description:
      "Build a career in accounting, banking or financial analysis, often with professional accreditation.",
    icon: "calculator",
  },
];
