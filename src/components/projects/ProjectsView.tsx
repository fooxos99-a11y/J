"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Spinner";
import { TextAction } from "@/components/ui/TextAction";
import { ConfirmModal } from "@/components/feedback/ConfirmModal";
import { ProjectDetailsModal } from "@/components/projects/ProjectDetailsModal";
import { ProjectFormModal } from "@/components/projects/ProjectFormModal";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { projectsService } from "@/services/projects.service";
import type { Project } from "@/types/projects";

const statusLabels = {
  draft: "مسودة",
  active: "قيد التنفيذ",
  completed: "مكتمل",
  paused: "متوقف",
};

const statusTones = {
  draft: "zinc",
  active: "yellow",
  completed: "green",
  paused: "red",
} as const;

const categoryLabels = {
  development: "تنموية",
  targeted_support: "دعوم مستهدفة",
  community: "عموم المجتمع",
  other: "أخرى",
};

function formatDate(value: string | null) {
  return value ? new Date(`${value}T12:00:00`).toLocaleDateString("ar-SA", { dateStyle: "medium" }) : "-";
}

function getCategoryLabel(project: Project) {
  return project.project_category === "other" ? project.project_category_other || "أخرى" : categoryLabels[project.project_category];
}

export function ProjectsView() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [detailsProject, setDetailsProject] = useState<Project | null>(null);
  const [deleteProject, setDeleteProject] = useState<Project | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "error">("error");

  const sortedProjects = useMemo(() => projects, [projects]);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      setProjects(await projectsService.getProjects());
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر تحميل المشاريع");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadProjects();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadProjects]);

  function openNewProject() {
    setSelectedProject(null);
    setModalOpen(true);
  }

  function openEditProject(project: Project) {
    setSelectedProject(project);
    setModalOpen(true);
  }

  async function confirmDeleteProject() {
    if (!deleteProject) return;
    try {
      await projectsService.deleteProject(deleteProject.id);
      setDeleteProject(null);
      setMessageTone("success");
      setMessage("تم حذف المشروع");
      await loadProjects();
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر حذف المشروع");
    }
  }

  return (
    <DashboardLayout>
      <Card className="grid gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>المشاريع</CardTitle>
          <Button onClick={openNewProject}>إضافة مشروع</Button>
        </div>
        {message ? <Alert tone={messageTone}>{message}</Alert> : null}
        {loading ? (
          <div className="grid min-h-52 place-items-center">
            <Spinner />
          </div>
        ) : sortedProjects.length ? (
          <div className="grid gap-3 lg:grid-cols-2">
            {sortedProjects.map((project) => (
              <div key={project.id} className="grid gap-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm shadow-zinc-950/5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="grid gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-zinc-950">{project.name}</h3>
                      <Badge tone={statusTones[project.status]}>{statusLabels[project.status]}</Badge>
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs font-semibold text-zinc-500">
                      <span>{getCategoryLabel(project)}</span>
                      <span>{project.sector || "-"}</span>
                      <span>{project.district || "-"}</span>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <TextAction onClick={() => setDetailsProject(project)}>عرض</TextAction>
                    <TextAction onClick={() => openEditProject(project)}>تعديل</TextAction>
                    <TextAction tone="danger" onClick={() => setDeleteProject(project)}>حذف</TextAction>
                  </div>
                </div>

                <p className="line-clamp-2 min-h-10 text-sm leading-6 text-zinc-600">{project.description || "-"}</p>

                <div className="grid gap-2 rounded-xl bg-zinc-50 p-3 text-sm text-zinc-700 sm:grid-cols-3">
                  <Info label="مدير المشروع" value={project.project_manager || "-"} />
                  <Info label="بداية التنفيذ" value={formatDate(project.execution_start_date)} />
                  <Info label="النهاية" value={formatDate(project.execution_end_date)} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-zinc-200 bg-white p-6 text-center text-sm text-zinc-500">لا توجد مشاريع.</div>
        )}
      </Card>
      <ProjectFormModal
        open={modalOpen}
        project={selectedProject}
        onClose={() => setModalOpen(false)}
        onSaved={loadProjects}
      />
      <ProjectDetailsModal project={detailsProject} onClose={() => setDetailsProject(null)} />
      <ConfirmModal
        open={Boolean(deleteProject)}
        title={deleteProject ? `حذف مشروع ${deleteProject.name}` : "حذف مشروع"}
        confirmText="حذف"
        cancelText="إلغاء"
        onConfirm={confirmDeleteProject}
        onClose={() => setDeleteProject(null)}
      />
    </DashboardLayout>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-xs font-semibold text-zinc-500">{label}</span>
      <div className="mt-1 font-semibold text-zinc-800">{value}</div>
    </div>
  );
}
