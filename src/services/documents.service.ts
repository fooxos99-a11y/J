import { defaultAdditionCategories, defaultAdditions, defaultDocumentTemplates, legacyAdditionCategoryIds } from "@/constants/documents";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { DocumentAddition, DocumentAdditionCategory, DocumentTemplate } from "@/types/documents";

const templatesKey = "documents_templates";
const additionsKey = "documents_additions";
const additionCategoriesKey = "documents_addition_categories";
const bucket = "documents-assets";
const legacyAdditionCategories = new Set(legacyAdditionCategoryIds);

type TemplateRow = {
  id: string;
  name: string;
  category: DocumentTemplate["category"];
  content: string;
  favorite: boolean | null;
  updated_at: string | null;
};

type AdditionRow = {
  id: string;
  category_id: string;
  name: string;
  kind: DocumentAddition["kind"];
  value: string;
  mime_type: string | null;
};

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  const value = window.localStorage.getItem(key);
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

function clientOrNull() {
  return isSupabaseConfigured && supabase ? supabase : null;
}

function safeStorageFileName(fileName: string) {
  const parts = fileName.split(".");
  const extension = parts.length > 1 ? parts.pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") : "";
  const baseName = parts.join(".").trim() || "file";
  const safeBase = baseName
    .normalize("NFKD")
    .replace(/[^\w-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "file";

  return extension ? `${safeBase}.${extension}` : safeBase;
}

function toTemplate(row: TemplateRow): DocumentTemplate {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    content: row.content,
    favorite: Boolean(row.favorite),
    updatedAt: row.updated_at ?? new Date().toISOString(),
  };
}

function toAddition(row: AdditionRow): DocumentAddition {
  return {
    id: row.id,
    categoryId: row.category_id,
    name: row.name,
    kind: row.kind,
    value: row.value,
    mimeType: row.mime_type ?? undefined,
  };
}

function visibleAdditionCategories(categories: DocumentAdditionCategory[]) {
  return categories.filter((category) => !legacyAdditionCategories.has(category.id));
}

function visibleAdditions(additions: DocumentAddition[]) {
  return additions.filter((addition) => !legacyAdditionCategories.has(addition.categoryId));
}

export const documentsService = {
  async getTemplates() {
    const client = clientOrNull();
    if (!client) return readStorage<DocumentTemplate[]>(templatesKey, defaultDocumentTemplates);

    const { data, error } = await client.from("document_templates").select("*").order("favorite", { ascending: false }).order("updated_at", { ascending: false });
    if (error) throw error;
    return data?.length ? (data as TemplateRow[]).map(toTemplate) : defaultDocumentTemplates;
  },

  async saveTemplate(template: DocumentTemplate) {
    const client = clientOrNull();
    const nextTemplate = { ...template, updatedAt: new Date().toISOString() };
    if (!client) {
      const templates = readStorage<DocumentTemplate[]>(templatesKey, defaultDocumentTemplates);
      writeStorage(templatesKey, templates.some((item) => item.id === template.id)
        ? templates.map((item) => item.id === template.id ? nextTemplate : item)
        : [nextTemplate, ...templates]);
      return nextTemplate;
    }

    const { data, error } = await client
      .from("document_templates")
      .upsert({
        id: template.id,
        name: template.name,
        category: template.category,
        content: template.content,
        favorite: Boolean(template.favorite),
        updated_at: nextTemplate.updatedAt,
      })
      .select("*")
      .single();
    if (error) throw error;
    return toTemplate(data as TemplateRow);
  },

  async deleteTemplate(id: string) {
    const client = clientOrNull();
    if (!client) {
      writeStorage(templatesKey, readStorage<DocumentTemplate[]>(templatesKey, defaultDocumentTemplates).filter((item) => item.id !== id));
      return;
    }
    const { error } = await client.from("document_templates").delete().eq("id", id);
    if (error) throw error;
  },

  async getAdditionCategories() {
    const client = clientOrNull();
    if (!client) return visibleAdditionCategories(readStorage<DocumentAdditionCategory[]>(additionCategoriesKey, defaultAdditionCategories));

    const { data, error } = await client.from("document_addition_categories").select("*").order("name", { ascending: true });
    if (error) throw error;
    return visibleAdditionCategories(data?.length ? data as DocumentAdditionCategory[] : defaultAdditionCategories);
  },

  async saveAdditionCategory(category: DocumentAdditionCategory) {
    const client = clientOrNull();
    if (!client) {
      const categories = readStorage<DocumentAdditionCategory[]>(additionCategoriesKey, defaultAdditionCategories);
      writeStorage(additionCategoriesKey, categories.some((item) => item.id === category.id) ? categories.map((item) => item.id === category.id ? category : item) : [...categories, category]);
      return category;
    }

    const { data, error } = await client.from("document_addition_categories").upsert(category).select("*").single();
    if (error) throw error;
    return data as DocumentAdditionCategory;
  },

  async deleteAdditionCategory(id: string) {
    const client = clientOrNull();
    if (!client) {
      writeStorage(additionCategoriesKey, readStorage<DocumentAdditionCategory[]>(additionCategoriesKey, defaultAdditionCategories).filter((item) => item.id !== id));
      writeStorage(additionsKey, readStorage<DocumentAddition[]>(additionsKey, defaultAdditions).filter((item) => item.categoryId !== id));
      return;
    }
    const { error } = await client.from("document_addition_categories").delete().eq("id", id);
    if (error) throw error;
  },

  async getAdditions() {
    const client = clientOrNull();
    if (!client) return visibleAdditions(readStorage<DocumentAddition[]>(additionsKey, defaultAdditions));

    const { data, error } = await client.from("document_additions").select("*").order("name", { ascending: true });
    if (error) throw error;
    return visibleAdditions(data?.length ? (data as AdditionRow[]).map(toAddition) : defaultAdditions);
  },

  async saveAddition(addition: DocumentAddition) {
    const client = clientOrNull();
    if (!client) {
      const additions = readStorage<DocumentAddition[]>(additionsKey, defaultAdditions);
      writeStorage(additionsKey, additions.some((item) => item.id === addition.id) ? additions.map((item) => item.id === addition.id ? addition : item) : [...additions, addition]);
      return addition;
    }

    const { data, error } = await client
      .from("document_additions")
      .upsert({
        id: addition.id,
        category_id: addition.categoryId,
        name: addition.name,
        kind: addition.kind,
        value: addition.value,
        mime_type: addition.mimeType ?? null,
      })
      .select("*")
      .single();
    if (error) throw error;
    return toAddition(data as AdditionRow);
  },

  async deleteAddition(id: string) {
    const client = clientOrNull();
    if (!client) {
      writeStorage(additionsKey, readStorage<DocumentAddition[]>(additionsKey, defaultAdditions).filter((item) => item.id !== id));
      return;
    }
    const { error } = await client.from("document_additions").delete().eq("id", id);
    if (error) throw error;
  },

  async uploadAdditionFile(categoryId: string, file: File, name = file.name) {
    if (!file.type.startsWith("image/")) throw new Error("يمكن رفع الصور فقط");
    const client = clientOrNull();
    const localAddition = async () => new Promise<DocumentAddition>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve({
        id: `addition-${Date.now()}-${file.name}`,
        categoryId,
        name,
        kind: file.type.startsWith("image/") ? "image" : "file",
        value: String(reader.result ?? ""),
        mimeType: file.type,
      });
      reader.readAsDataURL(file);
    });

    if (!client) return localAddition();

    const path = `${categoryId}/${crypto.randomUUID()}-${safeStorageFileName(file.name)}`;
    const { error: uploadError } = await client.storage.from(bucket).upload(path, file, { upsert: true });
    if (uploadError) throw uploadError;
    const { data } = client.storage.from(bucket).getPublicUrl(path);
    return {
      id: `addition-${Date.now()}`,
      categoryId,
      name,
      kind: file.type.startsWith("image/") ? "image" : "file",
      value: data.publicUrl,
      mimeType: file.type,
    } satisfies DocumentAddition;
  },

  async uploadDocumentImage(file: File) {
    const client = clientOrNull();
    const localImage = async () => new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ""));
      reader.readAsDataURL(file);
    });

    if (!client) return localImage();

    const path = `editor/${crypto.randomUUID()}-${safeStorageFileName(file.name)}`;
    const { error: uploadError } = await client.storage.from(bucket).upload(path, file, { upsert: true });
    if (uploadError) throw uploadError;
    const { data } = client.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  },
};
