"use client";

import { useState } from "react";
import { AdditionItemsList } from "@/components/documents/AdditionItemsList";
import { ConfirmModal } from "@/components/feedback/ConfirmModal";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { Input } from "@/components/ui/Input";
import { TextAction } from "@/components/ui/TextAction";
import type { DocumentAddition, DocumentAdditionCategory } from "@/types/documents";

type AdditionsPanelProps = {
  categories: DocumentAdditionCategory[];
  additions: DocumentAddition[];
  onInsert: (addition: DocumentAddition) => void;
  onDeleteAddition: (addition: DocumentAddition) => Promise<void>;
  onSaveCategory: (category: DocumentAdditionCategory) => Promise<void>;
  onDeleteCategory: (category: DocumentAdditionCategory) => Promise<void>;
  onUploadImage: (categoryId: string, file: File, name: string) => Promise<void>;
};

export function AdditionsPanel({ categories, additions, onInsert, onDeleteAddition, onSaveCategory, onDeleteCategory, onUploadImage }: AdditionsPanelProps) {
  const [open, setOpen] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [pendingDelete, setPendingDelete] = useState<
    { type: "category"; value: DocumentAdditionCategory } | { type: "addition"; value: DocumentAddition } | null
  >(null);

  function addCategory() {
    const name = newCategoryName.trim();
    if (!name) return;
    const category = { id: `category-${Date.now()}`, name };
    void onSaveCategory(category);
    setNewCategoryName("");
    setAddingCategory(false);
  }

  function removeCategory(category: DocumentAdditionCategory) {
    setPendingDelete({ type: "category", value: category });
  }

  function removeAddition(addition: DocumentAddition) {
    setPendingDelete({ type: "addition", value: addition });
  }

  function confirmDelete() {
    if (!pendingDelete) return;
    if (pendingDelete.type === "category") {
      void onDeleteCategory(pendingDelete.value);
      if (selectedCategoryId === pendingDelete.value.id) setSelectedCategoryId("");
    } else {
      void onDeleteAddition(pendingDelete.value);
    }
    setPendingDelete(null);
  }

  const selectedCategory = categories.find((category) => category.id === selectedCategoryId) ?? null;

  function togglePanel() {
    if (open && selectedCategoryId) {
      setSelectedCategoryId("");
      return;
    }
    setOpen((value) => !value);
  }

  return (
    <>
    <aside className="relative w-full lg:sticky lg:top-24 lg:w-72">
      <Button type="button" variant="secondary" className={`w-full justify-center rounded-lg ${open ? "rounded-b-none" : ""}`} onClick={togglePanel}>
        الإضافات
      </Button>

      {open ? (
        <div className="absolute inset-x-0 top-full z-30 max-h-[70vh] overflow-y-auto rounded-b-lg border border-t-0 border-zinc-200 bg-white p-1.5 shadow-xl">
          {selectedCategory ? (
            <div>
              <AdditionItemsList
                categoryId={selectedCategory.id}
                additions={additions.filter((addition) => addition.categoryId === selectedCategory.id)}
                onInsert={onInsert}
                onDelete={removeAddition}
                onUploadImage={onUploadImage}
              />
            </div>
          ) : (
            <div className="grid">
            {categories.map((category) => (
              <div key={category.id} className="grid grid-cols-[1fr_auto] items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-10 w-full justify-start rounded-md px-2"
                  onClick={() => setSelectedCategoryId(category.id)}
                >
                  {category.name}
                </Button>
                <IconButton className="size-8 text-rose-600" aria-label={`حذف تصنيف ${category.name}`} onClick={() => removeCategory(category)}>
                  <svg className="size-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </IconButton>
              </div>
            ))}

            {addingCategory ? (
              <div className="grid gap-2 border-t border-zinc-100 p-2">
                <Input autoFocus value={newCategoryName} placeholder="اسم التصنيف" onChange={(event) => setNewCategoryName(event.target.value)} onKeyDown={(event) => event.key === "Enter" && addCategory()} />
                <Button type="button" className="min-h-9 rounded-lg px-3" onClick={addCategory}>حفظ</Button>
              </div>
            ) : (
              <TextAction className="min-h-10 w-full border-t border-zinc-100 px-2 text-right font-semibold text-teal-700 hover:bg-teal-50" onClick={() => setAddingCategory(true)}>إضافة</TextAction>
            )}
            </div>
          )}
          </div>
      ) : null}
    </aside>
    <ConfirmModal
      open={Boolean(pendingDelete)}
      title={pendingDelete?.type === "category" ? "حذف التصنيف وكل عناصره؟" : "حذف العنصر؟"}
      onConfirm={confirmDelete}
      onClose={() => setPendingDelete(null)}
    />
    </>
  );
}
