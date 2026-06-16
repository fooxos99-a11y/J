"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Table } from "@/components/ui/Table";
import { TextAction } from "@/components/ui/TextAction";
import { Textarea } from "@/components/ui/Textarea";
import { defaultProjectStages, defaultProjectSwot, projectsService } from "@/services/projects.service";
import type { Project, ProjectAttachment, ProjectBudgetType, ProjectCategory, ProjectPlanStage, ProjectStatus, ProjectSupportMechanism } from "@/types/projects";

type ProjectFormModalProps = {
  project: Project | null;
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
};

const steps = ["بيانات المشروع", "الرؤية والأهداف", "تحليل SWOT", "مخطط المشروع", "التنفيذ والفريق", "الميزانية والدعم", "المرفقات"];

const emptyProject: Partial<Project> = {
  name: "",
  description: "",
  sector: "",
  district: "",
  target_group: "",
  support_type: "",
  category: "",
  project_category: "development",
  project_category_other: "",
  implementing_entity: "",
  vision: "",
  mission: "",
  goals: "",
  swot: defaultProjectSwot,
  plan_stages: defaultProjectStages,
  execution_start_date: null,
  execution_end_date: null,
  project_manager: "",
  project_team: "",
  budget_type: "restricted",
  budget_amount: null,
  support_mechanism: "main_supporter",
  support_mechanism_other: "",
  status: "draft",
  draft_step: 0,
};

export function ProjectFormModal({ project, open, onClose, onSaved }: ProjectFormModalProps) {
  const [form, setForm] = useState<Partial<Project>>(emptyProject);
  const [step, setStep] = useState(0);
  const [attachments, setAttachments] = useState<ProjectAttachment[]>([]);
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentNotes, setAttachmentNotes] = useState("");
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "error">("success");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      const nextProject = project ? { ...project } : emptyProject;
      setForm(nextProject);
      setStep(Math.min(nextProject.draft_step ?? 0, steps.length - 1));
      setMessage("");
      setAttachmentFile(null);
      setAttachmentNotes("");
      if (project?.id) {
        projectsService.getAttachments(project.id).then(setAttachments).catch(() => setAttachments([]));
      } else {
        setAttachments([]);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, project]);

  function update<K extends keyof Project>(key: K, value: Project[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateSwot(key: keyof NonNullable<Project["swot"]>, value: string) {
    setForm((current) => ({ ...current, swot: { ...defaultProjectSwot, ...current.swot, [key]: value } }));
  }

  function updateStage(index: number, key: keyof ProjectPlanStage, value: string) {
    setForm((current) => {
      const stages = [...(current.plan_stages ?? defaultProjectStages)];
      stages[index] = { ...stages[index], [key]: value };
      return { ...current, plan_stages: stages };
    });
  }

  async function saveProject(nextStep = step) {
    setSaving(true);
    try {
      const saved = await projectsService.saveProject({ ...form, draft_step: nextStep });
      setForm(saved);
      setMessageTone("success");
      setMessage("تم الحفظ");
      onSaved();
      return saved;
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر حفظ المشروع");
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function nextStep() {
    const next = Math.min(step + 1, steps.length - 1);
    const saved = await saveProject(next);
    if (saved) setStep(next);
  }

  async function uploadAttachment() {
    const projectId = form.id;
    if (!projectId) {
      setMessageTone("error");
      setMessage("احفظ المشروع قبل رفع المرفقات");
      return;
    }
    if (!attachmentFile) {
      setMessageTone("error");
      setMessage("اختر ملف المرفق");
      return;
    }

    setSaving(true);
    try {
      await projectsService.uploadAttachment(projectId, attachmentFile, attachmentNotes);
      setAttachments(await projectsService.getAttachments(projectId));
      setAttachmentFile(null);
      setAttachmentNotes("");
      setMessageTone("success");
      setMessage("تم رفع المرفق");
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر رفع المرفق");
    } finally {
      setSaving(false);
    }
  }

  async function deleteAttachment(attachment: ProjectAttachment) {
    if (!form.id) return;
    setSaving(true);
    try {
      await projectsService.deleteAttachment(attachment);
      setAttachments(await projectsService.getAttachments(form.id));
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر حذف المرفق");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} title={project ? "تعديل مشروع" : "إضافة مشروع"} size="lg">
      <div className="grid gap-4">
        {message ? <Alert tone={messageTone}>{message}</Alert> : null}
        <div className="flex flex-wrap gap-2">
          {steps.map((item, index) => (
            <Button key={item} type="button" variant={index === step ? "primary" : "secondary"} className="min-h-9 px-3" onClick={() => setStep(index)}>
              {item}
            </Button>
          ))}
        </div>

        {step === 0 ? (
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="اسم المشروع"><Input value={form.name ?? ""} onChange={(event) => update("name", event.target.value)} /></Field>
            <Field label="القطاع"><Input value={form.sector ?? ""} onChange={(event) => update("sector", event.target.value)} /></Field>
            <Field label="الحي"><Input value={form.district ?? ""} onChange={(event) => update("district", event.target.value)} /></Field>
            <Field label="الفئة المستهدفة"><Input value={form.target_group ?? ""} onChange={(event) => update("target_group", event.target.value)} /></Field>
            <Field label="نوع الدعم"><Input value={form.support_type ?? ""} onChange={(event) => update("support_type", event.target.value)} /></Field>
            <Field label="الفئة"><Input value={form.category ?? ""} onChange={(event) => update("category", event.target.value)} /></Field>
            <Field label="فئة المشروع">
              <Select value={form.project_category ?? "development"} onChange={(event) => update("project_category", event.target.value as ProjectCategory)}>
                <option value="development">تنموية</option>
                <option value="targeted_support">دعوم مستهدفة</option>
                <option value="community">عموم المجتمع</option>
                <option value="other">أخرى</option>
              </Select>
            </Field>
            {form.project_category === "other" ? <Field label="فئة أخرى"><Input value={form.project_category_other ?? ""} onChange={(event) => update("project_category_other", event.target.value)} /></Field> : null}
            <Field label="الجهة المنفذة"><Input value={form.implementing_entity ?? ""} onChange={(event) => update("implementing_entity", event.target.value)} /></Field>
            <Field label="الوصف"><Textarea value={form.description ?? ""} onChange={(event) => update("description", event.target.value)} /></Field>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="grid gap-3">
            <Field label="الرؤية"><Textarea value={form.vision ?? ""} onChange={(event) => update("vision", event.target.value)} /></Field>
            <Field label="الرسالة"><Textarea value={form.mission ?? ""} onChange={(event) => update("mission", event.target.value)} /></Field>
            <Field label="الأهداف"><Textarea value={form.goals ?? ""} onChange={(event) => update("goals", event.target.value)} /></Field>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="نقاط القوة"><Textarea value={form.swot?.strengths ?? ""} onChange={(event) => updateSwot("strengths", event.target.value)} /></Field>
            <Field label="نقاط الضعف"><Textarea value={form.swot?.weaknesses ?? ""} onChange={(event) => updateSwot("weaknesses", event.target.value)} /></Field>
            <Field label="الفرص"><Textarea value={form.swot?.opportunities ?? ""} onChange={(event) => updateSwot("opportunities", event.target.value)} /></Field>
            <Field label="التهديدات"><Textarea value={form.swot?.threats ?? ""} onChange={(event) => updateSwot("threats", event.target.value)} /></Field>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="grid gap-3">
            {(form.plan_stages ?? defaultProjectStages).map((stage, index) => (
              <div key={stage.key} className="grid gap-3 rounded-xl border border-zinc-100 bg-zinc-50 p-3 md:grid-cols-3">
                <strong className="text-sm text-zinc-900">{stage.title}</strong>
                <Field label="الحالة"><Input value={stage.status} onChange={(event) => updateStage(index, "status", event.target.value)} /></Field>
                <Field label="التاريخ"><Input type="date" value={stage.date} onChange={(event) => updateStage(index, "date", event.target.value)} /></Field>
                <div className="md:col-span-3">
                  <Field label="ملاحظات"><Textarea value={stage.notes} onChange={(event) => updateStage(index, "notes", event.target.value)} /></Field>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {step === 4 ? (
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="تاريخ بداية التنفيذ"><Input type="date" value={form.execution_start_date ?? ""} onChange={(event) => update("execution_start_date", event.target.value)} /></Field>
            <Field label="تاريخ النهاية"><Input type="date" value={form.execution_end_date ?? ""} onChange={(event) => update("execution_end_date", event.target.value)} /></Field>
            <Field label="مدير المشروع"><Input value={form.project_manager ?? ""} onChange={(event) => update("project_manager", event.target.value)} /></Field>
            <Field label="فريق المشروع"><Textarea value={form.project_team ?? ""} onChange={(event) => update("project_team", event.target.value)} /></Field>
          </div>
        ) : null}

        {step === 5 ? (
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="نوع الميزانية">
              <Select value={form.budget_type ?? "restricted"} onChange={(event) => update("budget_type", event.target.value as ProjectBudgetType)}>
                <option value="restricted">مقيدة</option>
                <option value="open">مفتوحة</option>
              </Select>
            </Field>
            <Field label="المبلغ"><Input type="number" value={form.budget_amount ?? ""} onChange={(event) => update("budget_amount", event.target.value ? Number(event.target.value) : null)} /></Field>
            <Field label="آلية الدعم">
              <Select value={form.support_mechanism ?? "main_supporter"} onChange={(event) => update("support_mechanism", event.target.value as ProjectSupportMechanism)}>
                <option value="main_supporter">داعم أساسي</option>
                <option value="donations">تبرعات</option>
                <option value="other">أخرى</option>
              </Select>
            </Field>
            {form.support_mechanism === "other" ? <Field label="آلية أخرى"><Input value={form.support_mechanism_other ?? ""} onChange={(event) => update("support_mechanism_other", event.target.value)} /></Field> : null}
            <Field label="حالة المشروع">
              <Select value={form.status ?? "draft"} onChange={(event) => update("status", event.target.value as ProjectStatus)}>
                <option value="draft">مسودة</option>
                <option value="active">قيد التنفيذ</option>
                <option value="completed">مكتمل</option>
                <option value="paused">متوقف</option>
              </Select>
            </Field>
          </div>
        ) : null}

        {step === 6 ? (
          <div className="grid gap-4">
            <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
              <Field label="المرفق">
                <Input type="file" onChange={(event) => setAttachmentFile(event.target.files?.[0] ?? null)} />
              </Field>
              <Field label="ملاحظات">
                <Input value={attachmentNotes} onChange={(event) => setAttachmentNotes(event.target.value)} />
              </Field>
              <div className="flex items-end">
                <Button type="button" onClick={uploadAttachment} disabled={saving || !form.id}>رفع</Button>
              </div>
            </div>
            <Table<ProjectAttachment>
              data={attachments}
              columns={[
                { key: "file_name", header: "الملف", render: (row) => <a className="font-semibold text-teal-700 hover:text-teal-800" href={row.file_url} target="_blank">{row.file_name}</a> },
                { key: "notes", header: "ملاحظات", render: (row) => row.notes ?? "-" },
                { key: "created_at", header: "تاريخ الرفع", render: (row) => new Date(row.created_at).toLocaleDateString("ar-SA") },
                { key: "actions", header: "الإجراء", render: (row) => <TextAction tone="danger" onClick={() => deleteAttachment(row)}>حذف</TextAction> },
              ]}
            />
          </div>
        ) : null}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          <Button type="button" variant="secondary" onClick={onClose}>إغلاق</Button>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}>السابق</Button>
            <Button type="button" variant="secondary" onClick={() => saveProject(step)} disabled={saving}>{saving ? "جار الحفظ" : "حفظ كمسودة"}</Button>
            <Button type="button" onClick={step === steps.length - 1 ? () => saveProject(step) : nextStep} disabled={saving}>{step === steps.length - 1 ? "حفظ" : "التالي"}</Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1 text-sm font-semibold text-zinc-700">
      {label}
      {children}
    </label>
  );
}
