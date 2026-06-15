export type DocumentTemplateCategory =
  | "خطابات"
  | "نماذج"
  | "تعاميم"
  | "محاضر"
  | "تقارير"
  | "مراسلات"
  | "عقود"
  | "أخرى";

export type DocumentTemplate = {
  id: string;
  name: string;
  category: DocumentTemplateCategory;
  content: string;
  favorite?: boolean;
  updatedAt: string;
};

export type DocumentAdditionKind = "text" | "image" | "file";

export type DocumentAdditionCategory = {
  id: string;
  name: string;
};

export type DocumentAddition = {
  id: string;
  categoryId: string;
  name: string;
  kind: DocumentAdditionKind;
  value: string;
  mimeType?: string;
};
