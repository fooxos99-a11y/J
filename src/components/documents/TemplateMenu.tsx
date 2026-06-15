"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { TextAction } from "@/components/ui/TextAction";
import type { DocumentTemplate } from "@/types/documents";

type TemplateMenuProps = {
  templates: DocumentTemplate[];
  selectedTemplateId: string | null;
  onSelect: (template: DocumentTemplate) => void;
  onCreate: (name: string) => void;
};

export function TemplateMenu({ templates, selectedTemplateId, onSelect, onCreate }: TemplateMenuProps) {
  const [open, setOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const selected = templates.find((template) => template.id === selectedTemplateId);
  const sortedTemplates = [...templates].sort((a, b) => Number(Boolean(b.favorite)) - Number(Boolean(a.favorite)));

  return (
    <>
    <div className="relative w-full">
      <Button type="button" variant="secondary" className={`w-full justify-between rounded-lg ${open ? "rounded-b-none" : ""}`} onClick={() => setOpen((value) => !value)}>
        <span className="truncate">{selected ? selected.name : "القوالب"}</span>
      </Button>
      {open ? (
        <div className="absolute inset-x-0 top-full z-30 grid max-h-72 gap-1 overflow-y-auto rounded-b-lg border border-t-0 border-zinc-200 bg-white p-1.5 shadow-xl">
        {sortedTemplates.length ? sortedTemplates.map((template) => (
          <TextAction key={template.id} className="min-h-10 w-full rounded-md px-2 text-right hover:bg-teal-50" onClick={() => {
            onSelect(template);
            setOpen(false);
          }}>
            {template.name}
          </TextAction>
        )) : <div className="px-3 py-2 text-sm text-zinc-500">لا توجد قوالب</div>}
        <TextAction className="min-h-10 w-full border-t border-zinc-100 px-2 text-right font-semibold text-teal-700 hover:bg-teal-50" onClick={() => {
          setCreateOpen(true);
          setOpen(false);
        }}>
          إضافة قالب
        </TextAction>
        </div>
      ) : null}
    </div>
    <Modal open={createOpen} title="إضافة قالب">
      <div className="grid gap-3">
        <Input autoFocus value={name} placeholder="اسم القالب" onChange={(event) => setName(event.target.value)} onKeyDown={(event) => {
          if (event.key !== "Enter" || !name.trim()) return;
          onCreate(name.trim());
          setName("");
          setCreateOpen(false);
        }} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>إلغاء</Button>
          <Button type="button" disabled={!name.trim()} onClick={() => {
            onCreate(name.trim());
            setName("");
            setCreateOpen(false);
          }}>حفظ</Button>
        </div>
      </div>
    </Modal>
    </>
  );
}
