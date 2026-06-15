import type { AttendanceEntry, AttendanceSettings, Employee, PermissionRequest, WorkPeriod } from "@/types/attendance";
import { getMinutesBetween, getSaudiDayIndex } from "@/utils/attendance";

type ReportInput = {
  employees: Employee[];
  entries: AttendanceEntry[];
  permissions: PermissionRequest[];
  periods: WorkPeriod[];
  settings: AttendanceSettings;
  startDate: string;
  endDate: string;
};

function escapeCell(value: string | number) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function getInclusiveDays(startDate: string, endDate: string) {
  if (!startDate || !endDate || endDate < startDate) return 0;
  const start = new Date(`${startDate}T12:00:00`);
  const end = new Date(`${endDate}T12:00:00`);
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1);
}

function getWorkPeriod(entry: AttendanceEntry, employee: Employee | undefined, periods: WorkPeriod[]) {
  return (
    periods.find((period) => period.id === entry.period_id) ??
    periods.find((period) => period.is_active && period.name === employee?.work_template_name && period.work_days.includes(getSaudiDayIndex(entry.work_date))) ??
    null
  );
}

function getOfficialMinutes(period: WorkPeriod | null) {
  if (!period) return 0;
  return getMinutesBetween(`2026-01-01T${period.start_time}+03:00`, `2026-01-01T${period.end_time}+03:00`);
}

function getActualLateMinutes(entry: AttendanceEntry, period: WorkPeriod | null) {
  if (!period) return 0;
  const expected = new Date(`${entry.work_date}T${period.start_time}+03:00`);
  return Math.max(0, Math.floor((new Date(entry.check_in_at).getTime() - expected.getTime()) / 60000));
}

function getOvertimeMinutes(entry: AttendanceEntry, period: WorkPeriod | null, settings: AttendanceSettings) {
  if (!settings.overtime_enabled || !entry.check_out_at || !period) return 0;
  const periodEnd = new Date(`${entry.work_date}T${period.end_time}+03:00`);
  const checkOut = new Date(entry.check_out_at);
  const minutes = Math.max(0, Math.floor((checkOut.getTime() - periodEnd.getTime()) / 60000));
  return Math.min(minutes, Math.max(0, settings.overtime_daily_limit_minutes || 0));
}

function getPermissionMinutes(entry: AttendanceEntry, period: WorkPeriod | null, permissions: PermissionRequest[]) {
  const dayPermissions = permissions.filter((permission) => permission.employee_id === entry.employee_id && permission.permission_date === entry.work_date);
  if (!period) return dayPermissions.reduce((total, permission) => total + permission.minutes, 0);

  const lateStart = new Date(`${entry.work_date}T${period.start_time}+03:00`).getTime();
  const lateEnd = new Date(entry.check_in_at).getTime();

  return dayPermissions.reduce((total, permission) => {
    if (!permission.start_time || !permission.end_time) return total + permission.minutes;
    const permissionStart = new Date(`${entry.work_date}T${permission.start_time}+03:00`).getTime();
    const permissionEnd = new Date(`${entry.work_date}T${permission.end_time}+03:00`).getTime();
    return total + Math.max(0, Math.round((Math.min(lateEnd, permissionEnd) - Math.max(lateStart, permissionStart)) / 60000));
  }, 0);
}

function getPermissionOverLimit(employeeId: string, permissions: PermissionRequest[], monthlyLimit: number) {
  const monthly = new Map<string, number>();
  permissions
    .filter((permission) => permission.employee_id === employeeId)
    .forEach((permission) => {
      const key = permission.permission_date.slice(0, 7);
      monthly.set(key, (monthly.get(key) ?? 0) + permission.minutes);
    });

  return Array.from(monthly.values()).reduce((total, minutes) => total + Math.max(0, minutes - monthlyLimit), 0);
}

function getMinuteRate(employee: Employee | undefined, officialMinutes: number) {
  if (!employee?.monthly_salary || officialMinutes <= 0) return 0;
  return employee.monthly_salary / 30 / officialMinutes;
}

function money(value: number) {
  return value ? value.toFixed(2) : "0";
}

function table(headers: string[], rows: Array<Array<string | number>>) {
  return `
    <table>
      <thead><tr>${headers.map((header) => `<th>${escapeCell(header)}</th>`).join("")}</tr></thead>
      <tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeCell(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
    </table>
  `;
}

export function exportAttendanceSalaryReport({ employees, entries, permissions, periods, settings, startDate, endDate }: ReportInput) {
  const periodDays = getInclusiveDays(startDate, endDate);
  const rows = employees.map((employee) => {
    const employeeEntries = entries.filter((entry) => entry.employee_id === employee.id);
    let lateAfterGrace = 0;
    let deductibleLate = 0;
    let deductionAmount = 0;
    let overtimeMinutes = 0;
    let overtimeUsedForLate = 0;
    let approvedOvertimeMinutes = 0;
    let pendingOvertimeMinutes = 0;

    employeeEntries.forEach((entry) => {
      const period = getWorkPeriod(entry, employee, periods);
      const isWorkDay = Boolean(period?.work_days.includes(getSaudiDayIndex(entry.work_date)));
      if (!isWorkDay) return;

      const officialMinutes = getOfficialMinutes(period);
      const countedLate = getActualLateMinutes(entry, period) > settings.grace_minutes ? getActualLateMinutes(entry, period) : 0;
      const permissionsForLate = Math.min(countedLate, getPermissionMinutes(entry, period, permissions));
      const entryOvertime = getOvertimeMinutes(entry, period, settings);
      const overtimeForLate = settings.overtime_compensates_late ? Math.min(Math.max(0, countedLate - permissionsForLate), entryOvertime) : 0;
      const netOvertime = Math.max(0, entryOvertime - overtimeForLate);
      const deductedMinutes = Math.max(0, countedLate - permissionsForLate - overtimeForLate);

      lateAfterGrace += countedLate;
      deductibleLate += deductedMinutes;
      deductionAmount += deductedMinutes * getMinuteRate(employee, officialMinutes);
      overtimeMinutes += entryOvertime;
      overtimeUsedForLate += overtimeForLate;
      if (settings.overtime_requires_approval) {
        pendingOvertimeMinutes += netOvertime;
      } else {
        approvedOvertimeMinutes += netOvertime;
      }
    });

    const approvedPermissionMinutes = permissions
      .filter((permission) => permission.employee_id === employee.id)
      .reduce((total, permission) => total + permission.minutes, 0);

    return [
      employee.name,
      periodDays,
      lateAfterGrace,
      approvedPermissionMinutes,
      getPermissionOverLimit(employee.id, permissions, settings.monthly_permission_limit),
      overtimeMinutes,
      overtimeUsedForLate,
      approvedOvertimeMinutes,
      pendingOvertimeMinutes,
      deductibleLate,
      money(deductionAmount),
    ];
  });

  const html = `
    <html dir="rtl">
      <head>
        <meta charset="utf-8" />
        <style>
          body { font-family: Arial, sans-serif; direction: rtl; }
          h1 { color: #134e4a; }
          table { border-collapse: collapse; width: 100%; margin-bottom: 24px; }
          th { background: #ccfbf1; color: #134e4a; font-weight: 700; }
          th, td { border: 1px solid #d4d4d8; padding: 8px; text-align: right; white-space: nowrap; }
        </style>
      </head>
      <body>
        <h1>تقرير الحضور والغياب</h1>
        ${table(["الموظف", "عدد الأيام", "دقائق التأخير", "دقائق الاستئذان", "استئذان خارج الرصيد", "الإضافي المحتسب", "إضافي عوض التأخير", "الإضافي المعتمد", "إضافي بانتظار الاعتماد", "دقائق الخصم", "قيمة الاستقطاع"], rows)}
      </body>
    </html>
  `;

  const blob = new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `تقرير الحضور والغياب-${startDate}-إلى-${endDate}.xls`;
  link.click();
  URL.revokeObjectURL(url);
}
