import type { AttendanceEntry, Employee, EmployeeRequest, EmployeeTransaction, WorkPeriod } from "@/types/attendance";
import type { EmployeeTask } from "@/types/tasks";
import { getSaudiDate, getSaudiDayIndex } from "@/utils/attendance";

export type StatisticsPeriod = "today" | "week" | "month" | "year";

export type EmployeeStatistics = {
  employee: Employee;
  attendance: number;
  discipline: number;
  tasks: number;
  requests: number;
  transactions: number;
};

type BuildStatisticsInput = {
  employees: Employee[];
  entries: AttendanceEntry[];
  tasks: EmployeeTask[];
  requests: EmployeeRequest[];
  transactions: EmployeeTransaction[];
  periods: WorkPeriod[];
  startDate: string;
  endDate: string;
};

function clampPercent(value: number) {
  if (!Number.isFinite(value)) return 100;
  return Math.min(100, Math.max(0, Math.round(value)));
}

function inDateRange(date: string, startDate: string, endDate: string) {
  return date >= startDate && date <= endDate;
}

function isoDate(value: string) {
  return value.slice(0, 10);
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(date.getDate() + days);
  return next;
}

function formatDate(date: Date) {
  return getSaudiDate(date);
}

function getEmployeePeriods(employee: Employee, periods: WorkPeriod[]) {
  const matching = employee.work_template_name ? periods.filter((period) => period.name === employee.work_template_name) : periods;
  return matching.filter((period) => period.is_active);
}

function countExpectedWorkDays(employee: Employee, periods: WorkPeriod[], startDate: string, endDate: string) {
  const employeePeriods = getEmployeePeriods(employee, periods);
  if (!employeePeriods.length) return 0;

  let total = 0;
  let current = new Date(`${startDate}T12:00:00+03:00`);
  const end = new Date(`${endDate}T12:00:00+03:00`);

  while (current <= end) {
    const date = formatDate(current);
    const day = getSaudiDayIndex(date);
    if (employeePeriods.some((period) => period.work_days.includes(day))) total += 1;
    current = addDays(current, 1);
  }

  return total;
}

function completionPercent(total: number, done: number) {
  if (total <= 0) return 100;
  return clampPercent((done / total) * 100);
}

export function getStatisticsDateRange(period: StatisticsPeriod) {
  const end = new Date();
  const start = new Date(end);

  if (period === "week") start.setDate(end.getDate() - 6);
  if (period === "month") start.setMonth(end.getMonth() - 1);
  if (period === "year") start.setFullYear(end.getFullYear() - 1);

  return {
    startDate: formatDate(start),
    endDate: formatDate(end),
  };
}

export function buildEmployeeStatistics({ employees, entries, tasks, requests, transactions, periods, startDate, endDate }: BuildStatisticsInput) {
  return employees.map<EmployeeStatistics>((employee) => {
    const employeeEntries = entries.filter((entry) => entry.employee_id === employee.id && inDateRange(entry.work_date, startDate, endDate));
    const attendedDays = new Set(employeeEntries.map((entry) => entry.work_date)).size;
    const expectedDays = countExpectedWorkDays(employee, periods, startDate, endDate);
    const lateDays = new Set(employeeEntries.filter((entry) => entry.late_minutes > 0).map((entry) => entry.work_date)).size;

    const employeeTasks = tasks.filter((task) => task.employee_id === employee.id && inDateRange(isoDate(task.created_at), startDate, endDate));
    const employeeRequests = requests.filter((request) => request.employee_id === employee.id && inDateRange(isoDate(request.created_at), startDate, endDate));
    const employeeTransactions = transactions.filter((transaction) => {
      const belongsToEmployee = transaction.from_employee_id === employee.id || transaction.to_employee_id === employee.id;
      return belongsToEmployee && inDateRange(isoDate(transaction.created_at), startDate, endDate);
    });

    return {
      employee,
      attendance: completionPercent(expectedDays, attendedDays),
      discipline: attendedDays ? completionPercent(attendedDays, Math.max(0, attendedDays - lateDays)) : 100,
      tasks: completionPercent(employeeTasks.length, employeeTasks.filter((task) => task.status === "done").length),
      requests: completionPercent(employeeRequests.length, employeeRequests.filter((request) => request.status !== "pending").length),
      transactions: completionPercent(employeeTransactions.length, employeeTransactions.filter((transaction) => transaction.status === "done").length),
    };
  });
}
