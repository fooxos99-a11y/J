"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { TextAction } from "@/components/ui/TextAction";
import type { DocumentAddition } from "@/types/documents";

type AdditionItemsListProps = {
  categoryId: string;
  additions: DocumentAddition[];
  onInsert: (addition: DocumentAddition) => void;
  onDelete: (addition: DocumentAddition) => void;
  onUploadImage: (categoryId: string, file: File, name: string) => Promise<void>;
};

function TrashIcon() {
  return (
    <svg className="size-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function AdditionItemsList({ categoryId, additions, onInsert, onDelete, onUploadImage }: AdditionItemsListProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [uploading, setUploading] = useState(false);

  function addFiles(files: FileList | null) {
    const file = files?.[0];
    if (!file?.type.startsWith("image/")) return;
    setPendingFile(file);
    setName("");
    if (fileRef.current) fileRef.current.value = "";
  }

  async function upload() {
    if (!pendingFile || !name.trim()) return;
    setUploading(true);
    try {
      await onUploadImage(categoryId, pendingFile, name.trim());
      setPendingFile(null);
      setName("");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="grid gap-1 border-t border-zinc-100 p-2">
      {additions.map((addition) => (
        <div key={addition.id} className="relative rounded-md hover:bg-zinc-100">
          <TextAction className="flex min-h-10 w-full min-w-0 items-center rounded-md px-2 pe-11 text-right" onClick={() => onInsert(addition)}>
            <span className="truncate">{addition.name}</span>
          </TextAction>
          <IconButton className="absolute end-1 top-1 size-8 text-rose-600" aria-label="حذف العنصر" onClick={() => onDelete(addition)}>
            <TrashIcon />
          </IconButton>
        </div>
      ))}
      {!additions.length ? <div className="px-2 py-2 text-sm text-zinc-500">لا توجد عناصر</div> : null}
      <TextAction className="min-h-10 w-full rounded-md px-2 text-right font-semibold text-teal-700 hover:bg-teal-50" onClick={() => fileRef.current?.click()}>
        إضافة
      </TextAction>
      <input ref={fileRef} className="sr-only" type="file" accept="image/*" onChange={(event) => addFiles(event.target.files)} />
      <Modal open={Boolean(pendingFile)} title="اسم الإضافة">
        <div className="grid gap-3">
          <Input autoFocus disabled={uploading} value={name} placeholder="أدخل اسم الإضافة" onChange={(event) => setName(event.target.value)} onKeyDown={(event) => event.key === "Enter" && void upload()} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" disabled={uploading} onClick={() => setPendingFile(null)}>إلغاء</Button>
            <Button type="button" disabled={uploading || !name.trim()} onClick={() => void upload()}>حفظ</Button>
          </div>
        </div>
      </Modal>
      {uploading ? (
        <div className="fixed inset-0 z-[100] grid cursor-wait place-items-center bg-white/70 backdrop-blur-sm" aria-live="assertive">
          <Spinner className="w-14 text-teal-600" />
        </div>
      ) : null}
    </div>
  );
}
