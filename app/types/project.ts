export interface Project {
  id: number;
  title: string;
  description: string;
  long_description?: string;
  image_url?: string;
  tech_stack: string; // JSON 문자열
  github_url?: string;
  demo_url?: string;
  category: string; // Includes custom legacy categories.
  featured: boolean;
  status: "completed" | "in_progress" | "archived";
  order_index: number;
  created_at: string;
  updated_at: string;
  content_key?: string | null;
  subtitle?: string | null;
  started_at?: string | null;
  ended_at?: string | null;
  period_label?: string | null;
  role?: string | null;
  development_status?: "completed" | "in_progress" | "discontinued" | "unknown" | null;
  deployment_status?: "deployed" | "field_used" | "store_published" | "not_deployed" | "retired" | "internal_use" | "poc" | "unknown" | null;
  status_label?: string | null;
  display_group?: "professional" | "personal" | "research_other" | "hidden" | null;
  description_format?: "plain" | "markdown" | null;
  dev_tools?: string | null;
  demo_label?: string | null;
  diagrams?: string | null;
}

export type ProjectCategory = Project["category"];
export type ProjectStatus = Project["status"];

export type ProjectErrors = {
  title?: string;
  description?: string;
  tech_stack?: string;
  category?: string;
  image_url?: string;
};
