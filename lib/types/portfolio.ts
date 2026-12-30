export type ProfileRow = {
  id: string;
  name: string;
  title: string | null;
  bio: string | null;
  image_url: string | null;
  created_at: string;
};

export type AboutRow = {
  id: string;
  description: string;
  created_at: string;
};

export type EducationRow = {
  id: string;
  title: string;
  institute: string;
  field: string | null;
  score: string | null;
  start_year: string;
  end_year: string;
  tech_stack: string[];
  is_visible: boolean;
  sort_order?: number;
  created_at: string;
};

export type ExperienceRow = {
  id: string;
  role: string;
  company: string;
  description: string;
  start_year: string;
  end_year: string;
  tech_stack: string[];
  is_visible: boolean;
  sort_order?: number;
  created_at: string;
};

export type ProjectRow = {
  id: string;
  title: string;
  description: string;
  tech_stack: string[];
  category: string;
  live_url: string | null;
  github_url: string | null;
  project_year: string | null;
  image_url: string | null;
  created_at: string;
  subheading: string | null;
  is_visible: boolean;
  sort_order?: number;
};

export type SkillCategoryRow = {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  sort_order: number;
  is_visible: boolean;
  created_at: string;
};

export type SkillRow = {
  id: string;
  category_id: string;
  name: string;
  icon: string | null;
  proficiency: string | null;
  description: string | null;
  url: string | null;
  sort_order: number;
  is_visible: boolean;
  created_at: string;
};

export type SkillCategoryWithSkills = SkillCategoryRow & {
  skills: SkillRow[];
};

export type ResumeSectionType =
  | "summary"
  | "skills"
  | "projects"
  | "experience"
  | "education"
  | "achievements"
  | "custom";

export type ResumeLink = {
  id: string;
  label: string;
  url: string;
  is_visible: boolean;
};

export type ResumeBullet = {
  id: string;
  text: string;
  sub_bullets?: string[];
};

export type ResumeRow = {
  id: string;
  name: string;
  target_role: string | null;
  full_name: string;
  title: string | null;
  subtitle: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  links: ResumeLink[];
  summary: string | null;
  summary_visible: boolean;
  created_at: string;
  updated_at: string;
};

export type ResumeSectionRow = {
  id: string;
  resume_id: string;
  section_type: ResumeSectionType;
  title: string;
  sort_order: number;
  is_visible: boolean;
  created_at: string;
};

export type ResumeItemRow = {
  id: string;
  resume_id: string;
  section_id: string;
  source_type: string | null;
  source_id: string | null;
  title: string;
  subtitle: string | null;
  meta_left: string | null;
  date_label: string | null;
  location: string | null;
  url: string | null;
  url_label: string | null;
  secondary_url: string | null;
  secondary_url_label: string | null;
  body: string | null;
  bullets: ResumeBullet[];
  tags: string[];
  sort_order: number;
  is_visible: boolean;
  created_at: string;
};

export type ResumeSectionWithItems = ResumeSectionRow & {
  items: ResumeItemRow[];
};

export type ResumeFull = ResumeRow & {
  sections: ResumeSectionWithItems[];
};

export const RESUME_SECTION_TYPES: {
  value: ResumeSectionType;
  label: string;
  defaultTitle: string;
}[] = [
  { value: "summary", label: "Summary / About", defaultTitle: "SUMMARY" },
  { value: "skills", label: "Skills", defaultTitle: "SKILLS" },
  { value: "projects", label: "Projects", defaultTitle: "PROJECTS" },
  {
    value: "experience",
    label: "Experience",
    defaultTitle: "PROFESSIONAL EXPERIENCE",
  },
  { value: "achievements", label: "Achievements", defaultTitle: "ACHIEVEMENTS" },
  { value: "education", label: "Education", defaultTitle: "EDUCATION" },
  { value: "custom", label: "Custom Section", defaultTitle: "ADDITIONAL" },
];

export const SKILL_PROFICIENCY_LEVELS = [
  "Beginner",
  "Intermediate",
  "Advanced",
  "Expert",
] as const;

export const PROJECT_CATEGORIES = [
  "All",
  "WordPress",
  "PHP/MySQL",
  "HTML/CSS",
  "JavaScript",
  "Bootstrap",
] as const;

/** Categories stored on `projects.category` (excludes the "All" tab). */
export const ADMIN_PROJECT_CATEGORIES = PROJECT_CATEGORIES.filter(
  (c): c is Exclude<(typeof PROJECT_CATEGORIES)[number], "All"> => c !== "All",
);
