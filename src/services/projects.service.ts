import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { Project, ProjectAttachment, ProjectPlanStage, ProjectSwot } from "@/types/projects";

export const projectAttachmentBucket = "project-attachments";

export const defaultProjectSwot: ProjectSwot = {
  strengths: "",
  weaknesses: "",
  opportunities: "",
  threats: "",
};

export const defaultProjectStages: ProjectPlanStage[] = [
  { key: "initiation", title: "مرحلة التجهيز والبدء", notes: "", status: "", date: "" },
  { key: "planning", title: "الإعداد والتخطيط", notes: "", status: "", date: "" },
  { key: "execution", title: "التنفيذ", notes: "", status: "", date: "" },
  { key: "monitoring", title: "المتابعة والتحكم", notes: "", status: "", date: "" },
  { key: "closing", title: "الإغلاق والتقييم", notes: "", status: "", date: "" },
];

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("إعدادات Supabase غير مكتملة");
  }

  return supabase;
}

function normalizeProject(project: Project): Project {
  return {
    ...project,
    swot: { ...defaultProjectSwot, ...(project.swot ?? {}) },
    plan_stages: Array.isArray(project.plan_stages) && project.plan_stages.length ? project.plan_stages : defaultProjectStages,
  };
}

function sanitizeFileName(name: string) {
  return name.replace(/[^\w.\-\u0600-\u06FF]+/g, "-");
}

export const projectsService = {
  async getProjects() {
    const client = requireClient();
    const { data, error } = await client
      .from("projects")
      .select("*")
      .order("updated_at", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data as Project[]).map(normalizeProject);
  },

  async saveProject(project: Partial<Project>) {
    const client = requireClient();
    const payload = {
      ...project,
      name: project.name?.trim() || "مشروع بدون اسم",
      swot: project.swot ?? defaultProjectSwot,
      plan_stages: project.plan_stages ?? defaultProjectStages,
      updated_at: new Date().toISOString(),
    };
    const query = project.id
      ? client.from("projects").update(payload).eq("id", project.id)
      : client.from("projects").insert(payload);
    const { data, error } = await query.select("*").single();
    if (error) throw error;
    return normalizeProject(data as Project);
  },

  async getAttachments(projectId: string) {
    const client = requireClient();
    const { data, error } = await client
      .from("project_attachments")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data as ProjectAttachment[];
  },

  async uploadAttachment(projectId: string, file: File, notes: string) {
    const client = requireClient();
    const filePath = `${projectId}/${Date.now()}-${sanitizeFileName(file.name)}`;
    const { error: uploadError } = await client.storage
      .from(projectAttachmentBucket)
      .upload(filePath, file, { upsert: false });
    if (uploadError) throw uploadError;

    const { data: publicData } = client.storage.from(projectAttachmentBucket).getPublicUrl(filePath);
    const { data, error } = await client
      .from("project_attachments")
      .insert({
        project_id: projectId,
        file_name: file.name,
        file_path: filePath,
        file_url: publicData.publicUrl,
        file_type: file.type || null,
        file_size: file.size,
        notes: notes.trim() || null,
      })
      .select("*")
      .single();
    if (error) throw error;
    return data as ProjectAttachment;
  },

  async deleteAttachment(attachment: ProjectAttachment) {
    const client = requireClient();
    const { error: storageError } = await client.storage.from(projectAttachmentBucket).remove([attachment.file_path]);
    if (storageError) throw storageError;
    const { error } = await client.from("project_attachments").delete().eq("id", attachment.id);
    if (error) throw error;
  },

  async deleteProject(projectId: string) {
    const client = requireClient();
    const attachments = await this.getAttachments(projectId);
    if (attachments.length) {
      const { error: storageError } = await client.storage
        .from(projectAttachmentBucket)
        .remove(attachments.map((attachment) => attachment.file_path));
      if (storageError) throw storageError;
    }
    const { error } = await client.from("projects").delete().eq("id", projectId);
    if (error) throw error;
  },
};
