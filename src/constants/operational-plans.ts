import type { OperationalPlan, PlanRecurrence } from "@/types/operational-plans";

export const arabicMonths = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

export const recurrenceLabels: Record<PlanRecurrence, string> = {
  weekly: "أسبوعي",
  monthly: "شهري",
  quarterly: "ربع سنوي",
  half_yearly: "نصف سنوي",
  yearly: "سنوي",
};

export const initialOperationalPlans: OperationalPlan[] = [
  {
    id: "plan-operations-2026",
    title: "الخطة التشغيلية لخدمة المستفيدين",
    description: "متابعة إنجاز مهام خدمة المستفيدين خلال السنة.",
    ownerId: "",
    owner: "إدارة التشغيل",
    recurrence: "monthly",
    monthlyTargets: [4, 4, 4, 4, 4, 4, 5, 4, 4, 4, 4, 3],
    adjustments: [
      {
        id: "adj-1",
        monthIndex: 6,
        amount: 1,
        note: "تعويض +1 من يونيو",
        createdAt: "2026-06-12",
      },
    ],
    tasks: [
      { id: "p1-m1-1", title: "مهمة يناير 1", monthIndex: 0, dueAt: "2026-01-07", status: "done" },
      { id: "p1-m1-2", title: "مهمة يناير 2", monthIndex: 0, dueAt: "2026-01-14", status: "done" },
      { id: "p1-m1-3", title: "مهمة يناير 3", monthIndex: 0, dueAt: "2026-01-21", status: "done" },
      { id: "p1-m1-4", title: "مهمة يناير 4", monthIndex: 0, dueAt: "2026-01-28", status: "done" },
      { id: "p1-m2-1", title: "مهمة فبراير 1", monthIndex: 1, dueAt: "2026-02-07", status: "done" },
      { id: "p1-m2-2", title: "مهمة فبراير 2", monthIndex: 1, dueAt: "2026-02-14", status: "done" },
      { id: "p1-m2-3", title: "مهمة فبراير 3", monthIndex: 1, dueAt: "2026-02-21", status: "done" },
      { id: "p1-m2-4", title: "مهمة فبراير 4", monthIndex: 1, dueAt: "2026-02-28", status: "done" },
      { id: "p1-m3-1", title: "مهمة مارس 1", monthIndex: 2, dueAt: "2026-03-07", status: "done" },
      { id: "p1-m3-2", title: "مهمة مارس 2", monthIndex: 2, dueAt: "2026-03-14", status: "done" },
      { id: "p1-m3-3", title: "مهمة مارس 3", monthIndex: 2, dueAt: "2026-03-21", status: "done" },
      { id: "p1-m3-4", title: "مهمة مارس 4", monthIndex: 2, dueAt: "2026-03-28", status: "done" },
      { id: "p1-m4-1", title: "مهمة أبريل 1", monthIndex: 3, dueAt: "2026-04-07", status: "done" },
      { id: "p1-m4-2", title: "مهمة أبريل 2", monthIndex: 3, dueAt: "2026-04-14", status: "done" },
      { id: "p1-m4-3", title: "مهمة أبريل 3", monthIndex: 3, dueAt: "2026-04-21", status: "done" },
      { id: "p1-m4-4", title: "مهمة أبريل 4", monthIndex: 3, dueAt: "2026-04-28", status: "done" },
      { id: "p1-m5-1", title: "مهمة مايو 1", monthIndex: 4, dueAt: "2026-05-07", status: "done" },
      { id: "p1-m5-2", title: "مهمة مايو 2", monthIndex: 4, dueAt: "2026-05-14", status: "done" },
      { id: "p1-m5-3", title: "مهمة مايو 3", monthIndex: 4, dueAt: "2026-05-21", status: "done" },
      { id: "p1-m5-4", title: "مهمة مايو 4", monthIndex: 4, dueAt: "2026-05-28", status: "done" },
      { id: "p1-m6-1", title: "مهمة يونيو 1", monthIndex: 5, dueAt: "2026-06-07", status: "done" },
      { id: "p1-m6-2", title: "مهمة يونيو 2", monthIndex: 5, dueAt: "2026-06-14", status: "done" },
      { id: "p1-m6-3", title: "مهمة يونيو 3", monthIndex: 5, dueAt: "2026-06-21", status: "done" },
    ],
  },
];
