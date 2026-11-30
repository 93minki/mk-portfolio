export type PersonalInfo = {
  id: number;
  key: string;
  value: string;
  created_at: string;
  updated_at: string;
};

// Optional entries when personal_info rows are collected into a key/value object.
export interface PortfolioSectionTexts {
  hero_keywords?: string | null;
  section_experience_title?: string | null;
  section_experience_subtitle?: string | null;
  section_skills_title?: string | null;
  section_skills_subtitle?: string | null;
  section_projects_title?: string | null;
  section_projects_subtitle?: string | null;
}
