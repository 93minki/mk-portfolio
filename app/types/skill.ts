export interface Skill {
  id: number;
  name: string;
  category: string;
  proficiency: number;
  icon_name: string | null;
  order_index: number;
  created_at: string;
  group_id?: number | null;
}

export interface SkillGroup {
  id: number;
  group_key: string;
  label: string;
  description?: string | null;
  tier: "core" | "additional";
  order_index: number;
  created_at: string;
  updated_at: string;
}
