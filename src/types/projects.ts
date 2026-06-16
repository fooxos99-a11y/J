export type ProjectStatus = "draft" | "active" | "completed" | "paused";
export type ProjectCategory = "development" | "targeted_support" | "community" | "other";
export type ProjectBudgetType = "restricted" | "open";
export type ProjectSupportMechanism = "main_supporter" | "donations" | "other";

export type ProjectSwot = {
  strengths: string;
  weaknesses: string;
  opportunities: string;
  threats: string;
};

export type ProjectPlanStage = {
  key: string;
  title: string;
  notes: string;
  status: string;
  date: string;
};

export type Project = {
  id: string;
  name: string;
  description: string | null;
  sector: string | null;
  district: string | null;
  target_group: string | null;
  support_type: string | null;
  category: string | null;
  project_category: ProjectCategory;
  project_category_other: string | null;
  implementing_entity: string | null;
  vision: string | null;
  mission: string | null;
  goals: string | null;
  swot: ProjectSwot;
  plan_stages: ProjectPlanStage[];
  execution_start_date: string | null;
  execution_end_date: string | null;
  project_manager: string | null;
  project_team: string | null;
  budget_type: ProjectBudgetType;
  budget_amount: number | null;
  support_mechanism: ProjectSupportMechanism;
  support_mechanism_other: string | null;
  status: ProjectStatus;
  draft_step: number;
  created_at: string;
  updated_at: string | null;
};

export type ProjectAttachment = {
  id: string;
  project_id: string;
  file_name: string;
  file_path: string;
  file_url: string;
  file_type: string | null;
  file_size: number | null;
  notes: string | null;
  created_at: string;
};
