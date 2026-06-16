"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { disciplinaryService } from "@/services/disciplinary.service";
import type { Employee } from "@/types/attendance";
import type { DisciplinaryActionType } from "@/types/disciplinary";

type DisciplinaryActionModalProps = {
  employee: Employee | null;
  issuedByEmployeeId?: string;
  onClose: () => void;
  onSaved: () => void;
};

function getTodayDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function DisciplinaryActionModal({ employee, issuedByEmployeeId, onClose, onSaved }: DisciplinaryActionModalProps) {
  const [actionType, setActionType] = useState<DisciplinaryActionType>("warning");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [actionDate, setActionDate] = useState(getTodayDate());
  const [requiresResponse, setRequiresResponse] = useState(false);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  function resetForm() {
    setActionType("warning");
    setTitle("");
    setDetails("");
    setActionDate(getTodayDate());
    setRequiresResponse(false);
    setMessage("");
  }

  function closeModal() {
    resetForm();
    onClose();
  }

  async function saveAction() {
    if (!employee) return;
    if (!title.trim() || !details.trim() || !actionDate) {
      setMessage("العنوان والتفاصيل والتاريخ مطلوبة");
      return;
    }

    try {
      setSaving(true);
      await disciplinaryService.save({
        employee_id: employee.id,
        issued_by_employee_id: issuedByEmployeeId || null,
        action_type: actionType,
        title: title.trim(),
        details: details.trim(),
        action_date: actionDate,
        requires_employee_response: requiresResponse,
        status: "open",
      });
      onSaved();
      closeModal();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر حفظ الإجراء");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={Boolean(employee)} title={employee ? `إجراء إداري - ${employee.name}` : "إجراء إداري"}>
      <div className="grid gap-4">
        {message ? <Alert tone="error">{message}</Alert> : null}
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="نوع الإجراء">
            <Select value={actionType} onChange={(event) => setActionType(event.target.value as DisciplinaryActionType)}>
              <option value="warning">إنذار</option>
              <option value="questioning">مساءلة</option>
              <option value="notice">لفت نظر</option>
              <option value="deduction">خصم</option>
            </Select>
          </Field>
          <Field label="التاريخ">
            <Input type="date" value={actionDate} onChange={(event) => setActionDate(event.target.value)} />
          </Field>
        </div>
        <Field label="العنوان">
          <Input value={title} onChange={(event) => setTitle(event.target.value)} />
        </Field>
        <Field label="التفاصيل">
          <Textarea value={details} onChange={(event) => setDetails(event.target.value)} />
        </Field>
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-zinc-100 bg-zinc-50 p-3 text-sm font-semibold text-zinc-800">
          <Checkbox checked={requiresResponse} onChange={(event) => setRequiresResponse(event.target.checked)} />
          يتطلب رد الموظف
        </label>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={closeModal}>إلغاء</Button>
          <Button type="button" onClick={saveAction} disabled={saving}>{saving ? "جار الحفظ" : "حفظ"}</Button>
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
