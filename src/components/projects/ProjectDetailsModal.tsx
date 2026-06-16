"use client";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import type { Project } from "@/types/projects";

type ProjectDetailsModalProps = {
  project: Project | null;
  onClose: () => void;
};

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

const budgetLabels = {
  restricted: "مقيدة",
  open: "مفتوحة",
};

const supportLabels = {
  main_supporter: "داعم أساسي",
  donations: "تبرعات",
  other: "أخرى",
};

function value(text?: string | number | null) {
  return text || "-";
}

function formatDate(date?: string | null) {
  return date ? new Date(`${date}T12:00:00`).toLocaleDateString("ar-SA", { dateStyle: "medium" }) : "-";
}

export function ProjectDetailsModal({ project, onClose }: ProjectDetailsModalProps) {
  if (!project) return null;

  return (
    <Modal open={Boolean(project)} title={project.name} size="lg">
      <div className="grid gap-5">
        <div className="flex flex-wrap gap-2">
          <Badge tone={statusTones[project.status]}>{statusLabels[project.status]}</Badge>
          <Badge tone="blue">{project.project_category === "other" ? project.project_category_other || "أخرى" : categoryLabels[project.project_category]}</Badge>
        </div>

        <Section title="بيانات المشروع">
          <Info label="الوصف" value={project.description} wide />
          <Info label="القطاع" value={project.sector} />
          <Info label="الحي" value={project.district} />
          <Info label="الفئة المستهدفة" value={project.target_group} />
          <Info label="نوع الدعم" value={project.support_type} />
          <Info label="الفئة" value={project.category} />
          <Info label="الجهة المنفذة" value={project.implementing_entity} />
        </Section>

        <Section title="التوجه الاستراتيجي">
          <Info label="الرؤية" value={project.vision} wide />
          <Info label="الرسالة" value={project.mission} wide />
          <Info label="الأهداف" value={project.goals} wide />
        </Section>

        <Section title="تحليل SWOT">
          <Info label="نقاط القوة" value={project.swot.strengths} />
          <Info label="نقاط الضعف" value={project.swot.weaknesses} />
          <Info label="الفرص" value={project.swot.opportunities} />
          <Info label="التهديدات" value={project.swot.threats} />
        </Section>

        <div className="grid gap-3">
          <h3 className="text-sm font-bold text-zinc-900">مخطط المشروع</h3>
          <div className="grid gap-2">
            {project.plan_stages.map((stage) => (
              <div key={stage.key} className="grid gap-2 rounded-xl border border-zinc-100 bg-zinc-50 p-3 md:grid-cols-[1fr_auto]">
                <div>
                  <strong className="text-sm text-zinc-900">{stage.title}</strong>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-zinc-600">{value(stage.notes)}</p>
                </div>
                <div className="text-sm text-zinc-600">
                  <div>{value(stage.status)}</div>
                  <div>{formatDate(stage.date)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <Section title="التنفيذ والفريق">
          <Info label="بداية التنفيذ" value={formatDate(project.execution_start_date)} />
          <Info label="النهاية" value={formatDate(project.execution_end_date)} />
          <Info label="مدير المشروع" value={project.project_manager} />
          <Info label="فريق المشروع" value={project.project_team} wide />
        </Section>

        <Section title="الميزانية والدعم">
          <Info label="نوع الميزانية" value={budgetLabels[project.budget_type]} />
          <Info label="المبلغ" value={project.budget_amount ? `${project.budget_amount} ريال` : "-"} />
          <Info label="آلية الدعم" value={project.support_mechanism === "other" ? project.support_mechanism_other || "أخرى" : supportLabels[project.support_mechanism]} />
        </Section>

        <div className="flex justify-end">
          <Button type="button" onClick={onClose}>إغلاق</Button>
        </div>
      </div>
    </Modal>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-3">
      <h3 className="text-sm font-bold text-zinc-900">{title}</h3>
      <div className="grid gap-3 md:grid-cols-2">{children}</div>
    </div>
  );
}

function Info({ label, value: infoValue, wide }: { label: string; value?: string | number | null; wide?: boolean }) {
  return (
    <div className={wide ? "md:col-span-2" : ""}>
      <span className="text-xs font-semibold text-zinc-500">{label}</span>
      <div className="mt-1 whitespace-pre-wrap rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2 text-sm text-zinc-800">{value(infoValue)}</div>
    </div>
  );
}
