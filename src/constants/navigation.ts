import { paths } from "@/routes/paths";

export type SidebarItem = {
  label: string;
  href: string;
};

export type SidebarGroup = {
  key: string;
  title: string;
  items: SidebarItem[];
};

export const sidebarGroups: SidebarGroup[] = [
  {
    key: "data",
    title: "البيانات",
    items: [
      { label: "التحضير", href: paths.dashboard },
      { label: "مهامي", href: paths.myTasks },
      { label: "طلباتي", href: paths.requests },
      { label: "المعاملات", href: paths.transactions },
      { label: "الخطة التشغيلية", href: paths.operationalPlan },
      { label: "السجل الوظيفي", href: paths.jobRecord },
    ],
  },
  {
    key: "customers",
    title: "العملاء",
    items: [
      { label: "بيانات العملاء", href: paths.customers },
      { label: "الإرسال عبر الواتس", href: paths.customerWhatsapp },
      { label: "الإرسال عبر الرسالة النصية", href: paths.customerSms },
    ],
  },
  {
    key: "projects",
    title: "المشاريع",
    items: [
      { label: "المشاريع", href: paths.projects },
    ],
  },
  {
    key: "accounting",
    title: "المحاسبة",
    items: [
      { label: "اعتمادات الصرف", href: paths.financeApprovals },
      { label: "لوحة المحاسب", href: paths.accountantDashboard },
      { label: "سجل المصروفات", href: paths.financeLedger },
    ],
  },
  {
    key: "employees",
    title: "الموظفين",
    items: [
      { label: "مهام الموظفين", href: paths.tasks },
      { label: "طلبات الموظفين", href: paths.employeeRequests },
      { label: "إدارة الموظفين", href: paths.employees },
      { label: "الإحصائيات", href: paths.statistics },
      { label: "التحضير اليدوي", href: paths.manualAttendance },
      { label: "الخطط التشغيلية", href: paths.operationalPlans },
      { label: "سجلات الموظفين", href: paths.employeeRecords },
    ],
  },
  {
    key: "services",
    title: "الخدمات",
    items: [
      { label: "المستندات", href: paths.documents },
    ],
  },
  {
    key: "settings",
    title: "الإعدادات",
    items: [
      { label: "إعدادات الحضور والانصراف", href: paths.attendanceSettings },
      { label: "الأرصدة والإجازات", href: paths.balancesLeaves },
    ],
  },
];
