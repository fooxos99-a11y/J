"use client";

import { useRef, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { financePriorityOptions, financeRequestTypeOptions } from "@/constants/finance";
import { financeService } from "@/services/finance.service";
import type { Employee } from "@/types/attendance";
import type { FinancePriority, FinanceRequestType } from "@/types/finance";

function today() {
  return new Date().toISOString().slice(0, 10);
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1 text-sm font-semibold text-zinc-700">
      {label}
      {children}
    </label>
  );
}

type FinanceRequestFormProps = {
  employee: Employee | null;
  onSaved: () => Promise<void>;
};

export function FinanceRequestForm({ employee, onSaved }: FinanceRequestFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [requestType, setRequestType] = useState<FinanceRequestType>("expense");
  const [amount, setAmount] = useState("");
  const [vendorName, setVendorName] = useState("");
  const [priority, setPriority] = useState<FinancePriority>("medium");
  const [requestDate, setRequestDate] = useState(today());
  const [attachments, setAttachments] = useState<File[]>([]);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "error" | "warning">("success");
  const fileRef = useRef<HTMLInputElement | null>(null);
  const canSubmit = Boolean(employee?.id && title.trim() && description.trim() && Number(amount) > 0);

  async function submit() {
    if (!employee?.id) {
      setMessageTone("warning");
      setMessage("سجل الدخول من أيقونة الحساب");
      return;
    }
    if (!canSubmit) {
      setMessageTone("error");
      setMessage("أكمل بيانات الطلب");
      return;
    }

    try {
      await financeService.createRequest({
        employee_id: employee.id,
        manager_id: null,
        title: title.trim(),
        description: description.trim(),
        request_type: requestType,
        amount_requested: Number(amount),
        vendor_name: vendorName.trim() || null,
        priority,
        request_date: requestDate,
        status: "approved",
      }, attachments);
      setTitle("");
      setDescription("");
      setAmount("");
      setVendorName("");
      setAttachments([]);
      setRequestDate(today());
      setMessageTone("success");
      setMessage("تم إرسال طلب الصرف للمحاسب");
      await onSaved();
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر حفظ الطلب");
    }
  }

  return (
    <div className="grid gap-4">
      {message ? <Alert tone={messageTone}>{message}</Alert> : null}

      <div className="grid gap-3 md:grid-cols-2">
        <Field label="عنوان الطلب">
          <Input value={title} onChange={(event) => setTitle(event.target.value)} />
        </Field>
        <Field label="نوع الصرف">
          <Select value={requestType} onChange={(event) => setRequestType(event.target.value as FinanceRequestType)}>
            {financeRequestTypeOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </Select>
        </Field>
      </div>

      <Field label="وصف الطلب">
        <Textarea value={description} onChange={(event) => setDescription(event.target.value)} />
      </Field>

      <div className="grid gap-3 md:grid-cols-5">
        <Field label="المبلغ المطلوب">
          <Input type="number" min="0" value={amount} onChange={(event) => setAmount(event.target.value)} />
        </Field>
        <Field label="الجهة أو المورد">
          <Input value={vendorName} onChange={(event) => setVendorName(event.target.value)} />
        </Field>
        <Field label="الأولوية">
          <Select value={priority} onChange={(event) => setPriority(event.target.value as FinancePriority)}>
            {financePriorityOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </Select>
        </Field>
        <Field label="تاريخ الطلب">
          <Input type="date" value={requestDate} onChange={(event) => setRequestDate(event.target.value)} />
        </Field>
        <Field label="المرفقات">
          <div className="flex min-h-11 items-center gap-2">
            <input ref={fileRef} className="sr-only" type="file" multiple onChange={(event) => setAttachments(Array.from(event.target.files ?? []))} />
            <Button type="button" variant="secondary" className="size-11 min-h-11 shrink-0 rounded-xl p-0" aria-label="المرفقات" onClick={() => fileRef.current?.click()}>
              <AttachmentIcon />
            </Button>
            {attachments.length ? <span className="text-sm font-semibold text-zinc-600">{attachments.length} ملف</span> : null}
          </div>
        </Field>
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <Button onClick={submit}>إرسال</Button>
      </div>
    </div>
  );
}

function AttachmentIcon() {
  return (
    <svg className="size-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m21 11.5-8.9 8.9a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
