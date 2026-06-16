"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { customersService } from "@/services/customers.service";
import type { Customer, CustomerSource } from "@/types/customers";

type CustomerFormModalProps = {
  customer: Customer | null;
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
};

const emptyCustomer: Partial<Customer> = {
  name: "",
  phone: "",
  donation_amount: null,
  source: "manual",
};

export function CustomerFormModal({ customer, open, onClose, onSaved }: CustomerFormModalProps) {
  const [form, setForm] = useState<Partial<Customer>>(emptyCustomer);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      setForm(customer ?? emptyCustomer);
      setMessage("");
    }, 0);
    return () => window.clearTimeout(timer);
  }, [customer, open]);

  async function saveCustomer() {
    if (!form.name?.trim() || !form.phone?.trim()) {
      setMessage("الاسم ورقم الجوال مطلوبان");
      return;
    }

    try {
      setSaving(true);
      await customersService.saveCustomer(form);
      onSaved();
      onClose();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر حفظ العميل");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} title={customer ? "تعديل عميل" : "إضافة عميل"} size="md">
      <div className="grid gap-4">
        {message ? <Alert tone="error">{message}</Alert> : null}
        <Field label="الاسم">
          <Input value={form.name ?? ""} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        </Field>
        <Field label="رقم الجوال">
          <Input value={form.phone ?? ""} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
        </Field>
        <Field label="مبلغ التبرع">
          <Input type="number" value={form.donation_amount ?? ""} onChange={(event) => setForm({ ...form, donation_amount: event.target.value ? Number(event.target.value) : null })} />
        </Field>
        <Field label="مصدر العميل">
          <Select value={form.source ?? "manual"} onChange={(event) => setForm({ ...form, source: event.target.value as CustomerSource })}>
            <option value="manual">يدوي</option>
            <option value="donation">تبرع</option>
            <option value="supporter">داعم</option>
          </Select>
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>إلغاء</Button>
          <Button type="button" onClick={saveCustomer} disabled={saving}>{saving ? "جار الحفظ" : "حفظ"}</Button>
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
