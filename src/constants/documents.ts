import type { DocumentAddition, DocumentAdditionCategory, DocumentTemplate, DocumentTemplateCategory } from "@/types/documents";

export const documentTemplateCategories: DocumentTemplateCategory[] = [
  "خطابات",
  "نماذج",
  "تعاميم",
  "محاضر",
  "تقارير",
  "مراسلات",
  "عقود",
  "أخرى",
];

export const legacyAdditionCategoryIds = [
  "signatures",
  "stamps",
  "logos",
  "fixed-data",
  "phrases",
  "smart-fields",
  "current-date",
];

export const defaultAdditionCategories: DocumentAdditionCategory[] = [];

export const defaultAdditions: DocumentAddition[] = [];

export const defaultDocumentTemplates: DocumentTemplate[] = [
  {
    id: "template-official-letter",
    name: "خطاب رسمي",
    category: "خطابات",
    favorite: true,
    updatedAt: "2026-01-01T00:00:00.000Z",
    content: "<p style=\"text-align:center\"><strong>خطاب رسمي</strong></p><p>السلام عليكم ورحمة الله وبركاته،</p><p>نفيدكم بأن...</p><p><br></p><p>وتقبلوا تحياتنا،</p>",
  },
  {
    id: "template-meeting-minutes",
    name: "محضر اجتماع",
    category: "محاضر",
    updatedAt: "2026-01-01T00:00:00.000Z",
    content: "<p style=\"text-align:center\"><strong>محضر اجتماع</strong></p><p>موضوع الاجتماع:</p><p>تاريخ الاجتماع:</p><table><tbody><tr><td><strong>البند</strong></td><td><strong>التوصية</strong></td></tr><tr><td>البند الأول</td><td></td></tr></tbody></table>",
  },
  {
    id: "template-circular",
    name: "تعميم",
    category: "تعاميم",
    updatedAt: "2026-01-01T00:00:00.000Z",
    content: "<p style=\"text-align:center\"><strong>تعميم</strong></p><p>إلى جميع الموظفين،</p><p>نود إشعاركم بما يلي:</p><p>البند الأول</p><p>البند الثاني</p>",
  },
  {
    id: "template-report",
    name: "تقرير",
    category: "تقارير",
    updatedAt: "2026-01-01T00:00:00.000Z",
    content: "<p style=\"text-align:center\"><strong>تقرير</strong></p><p><strong>الموضوع:</strong></p><p><strong>الملخص:</strong></p><p><strong>التوصيات:</strong></p>",
  },
  {
    id: "template-request-form",
    name: "نموذج طلب",
    category: "نماذج",
    updatedAt: "2026-01-01T00:00:00.000Z",
    content: "<p style=\"text-align:center\"><strong>نموذج طلب</strong></p><table><tbody><tr><td>اسم مقدم الطلب</td><td></td></tr><tr><td>نوع الطلب</td><td></td></tr><tr><td>التفاصيل</td><td></td></tr></tbody></table>",
  },
];
