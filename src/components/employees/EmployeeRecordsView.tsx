"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { Table, type Column } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { usePagination } from "@/hooks/usePagination";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { attendanceService } from "@/services/attendance.service";
import { disciplinaryService } from "@/services/disciplinary.service";
import { transactionsService } from "@/services/transactions.service";
import type { AttendanceEntry, AttendanceSettings, Employee, EmployeeRequest, EmployeeTransaction, PermissionRequest, WorkPeriod } from "@/types/attendance";
import type { EmployeeDisciplinaryAction } from "@/types/disciplinary";
import { formatHours } from "@/utils/attendance";
import { exportAttendanceSalaryReport } from "@/utils/attendanceSalaryReport";

const requestTypeLabels = {
  leave: "إجازة",
  permission: "استئذان",
  overtime: "طلب وقت إضافي",
  financial: "طلب مالي",
  general: "طلب عام",
};

const requestStatusLabels = {
  pending: "قيد المراجعة",
  approved: "مقبول",
  rejected: "مرفوض",
};

const attendanceStatusLabels = {
  present: "حاضر",
  late: "متأخر",
  absent: "غائب",
  leave: "إجازة",
  rest: "-",
  official_holiday: "إجازة رسمية",
};

const transactionStatusLabels = {
  pending: "قيد التنفيذ",
  done: "منجزة",
};

const disciplinaryActionTypeLabels = {
  warning: "إنذار",
  questioning: "مساءلة",
  notice: "لفت نظر",
  deduction: "خصم",
};

const disciplinaryStatusLabels = {
  open: "مفتوح",
  responded: "تم الرد",
  closed: "مغلق",
  cancelled: "ملغي",
};

const allEmployeesValue = "all";
type AttendanceRecord = AttendanceEntry & { employee_name?: string };

function getTodayDate() {
  return formatInputDate(new Date());
}

function getMonthStartDate() {
  const today = new Date();
  return formatInputDate(new Date(today.getFullYear(), today.getMonth(), 1));
}

function formatInputDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDateTime(value: string | null) {
  return value ? new Date(value).toLocaleString("ar-SA", { dateStyle: "medium", timeStyle: "short" }) : "-";
}

function formatDate(value: string | null) {
  return value ? new Date(`${value}T12:00:00`).toLocaleDateString("ar-SA", { dateStyle: "medium" }) : "-";
}

export function EmployeeRecordsView() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [entries, setEntries] = useState<AttendanceRecord[]>([]);
  const [requests, setRequests] = useState<EmployeeRequest[]>([]);
  const [approvedPermissionRequests, setApprovedPermissionRequests] = useState<PermissionRequest[]>([]);
  const [periods, setPeriods] = useState<WorkPeriod[]>([]);
  const [settings, setSettings] = useState<AttendanceSettings | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [assignedToEmployee, setAssignedToEmployee] = useState<EmployeeTransaction[]>([]);
  const [assignedByEmployee, setAssignedByEmployee] = useState<EmployeeTransaction[]>([]);
  const [disciplinaryActions, setDisciplinaryActions] = useState<EmployeeDisciplinaryAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const hasInvalidDateRange = Boolean(startDate && endDate && endDate < startDate);
  const filteredEntries = useMemo(
    () => entries.filter((entry) => (!startDate || entry.work_date >= startDate) && (!endDate || entry.work_date <= endDate)),
    [endDate, entries, startDate],
  );
  const filteredRequests = useMemo(
    () => requests.filter((request) => {
      const date = request.start_date ?? request.created_at.slice(0, 10);
      return (!startDate || date >= startDate) && (!endDate || date <= endDate);
    }),
    [endDate, requests, startDate],
  );
  const filteredLeaveRequests = useMemo(() => filteredRequests.filter((item) => item.request_type === "leave"), [filteredRequests]);
  const filteredPermissionRequests = useMemo(() => filteredRequests.filter((item) => item.request_type === "permission"), [filteredRequests]);
  const filteredOvertimeRequests = useMemo(() => filteredRequests.filter((item) => item.request_type === "overtime"), [filteredRequests]);
  const transactionRows = useMemo(
    () => [...assignedToEmployee, ...assignedByEmployee].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [assignedByEmployee, assignedToEmployee],
  );

  const loadEmployees = useCallback(async () => {
    try {
      const nextEmployees = await attendanceService.getEmployees();
      setEmployees(nextEmployees);
      setSelectedEmployeeId((current) => current || nextEmployees[0]?.id || "");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر تحميل الموظفين");
    }
  }, []);

  const loadRecords = useCallback(async () => {
    if (!selectedEmployeeId || !employees.length) return;
    setLoading(true);
    setMessage("");

    try {
      const selectedEmployees = selectedEmployeeId === allEmployeesValue ? employees : employees.filter((employee) => employee.id === selectedEmployeeId);
      const selectedIds = selectedEmployees.map((employee) => employee.id);
      const employeeNameMap = new Map(employees.map((employee) => [employee.id, employee.name]));
      const [nextEntries, nextRequests, nextPermissions, nextPeriods, nextSettings, nextAssignedToEmployee, nextAssignedByEmployee, nextDisciplinaryActions] = await Promise.all([
        selectedEmployeeId === allEmployeesValue ? attendanceService.getEntriesForEmployees(selectedIds) : attendanceService.getAllEntries(selectedEmployeeId),
        selectedEmployeeId === allEmployeesValue ? attendanceService.getAllEmployeeRequests() : attendanceService.getEmployeeRequests(selectedEmployeeId),
        attendanceService.getPermissionRequestsForEmployees(selectedIds),
        attendanceService.getPeriods(),
        attendanceService.getSettings(),
        selectedEmployeeId === allEmployeesValue ? Promise.resolve([]) : transactionsService.getAssignedToMe(selectedEmployeeId),
        selectedEmployeeId === allEmployeesValue ? Promise.resolve([]) : transactionsService.getAssignedByMe(selectedEmployeeId),
        selectedEmployeeId === allEmployeesValue ? disciplinaryService.getForEmployees(selectedIds) : disciplinaryService.getForEmployee(selectedEmployeeId),
      ]);

      setEntries(nextEntries.map((entry) => ({ ...entry, employee_name: employeeNameMap.get(entry.employee_id) ?? "-" })));
      setRequests(nextRequests);
      setApprovedPermissionRequests(nextPermissions);
      setPeriods(nextPeriods);
      setSettings(nextSettings);
      setAssignedToEmployee(nextAssignedToEmployee);
      setAssignedByEmployee(nextAssignedByEmployee);
      setDisciplinaryActions(nextDisciplinaryActions.map((action) => ({ ...action, employee_name: employeeNameMap.get(action.employee_id) ?? "-" })));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر تحميل سجل الموظف");
    } finally {
      setLoading(false);
    }
  }, [employees, selectedEmployeeId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadEmployees();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadEmployees]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setStartDate(getMonthStartDate());
      setEndDate(getTodayDate());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadRecords();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadRecords]);

  const exportReport = useCallback(() => {
    if (!settings) return;
    const reportEmployees = selectedEmployeeId === allEmployeesValue ? employees : employees.filter((employee) => employee.id === selectedEmployeeId);
    exportAttendanceSalaryReport({
      employees: reportEmployees,
      entries: filteredEntries,
      permissions: approvedPermissionRequests.filter((permission) => (!startDate || permission.permission_date >= startDate) && (!endDate || permission.permission_date <= endDate)),
      overtimeRequests: filteredOvertimeRequests,
      periods,
      settings,
      startDate,
      endDate,
    });
  }, [approvedPermissionRequests, employees, endDate, filteredEntries, filteredOvertimeRequests, periods, selectedEmployeeId, settings, startDate]);

  const attendanceColumns: Column<AttendanceRecord>[] = [
    ...(selectedEmployeeId === allEmployeesValue ? [{ key: "employee_name", header: "الموظف" }] : []),
    { key: "work_date", header: "التاريخ", render: (row) => formatDate(row.work_date) },
    { key: "check_in_at", header: "الحضور", render: (row) => formatDateTime(row.check_in_at) },
    { key: "check_out_at", header: "الانصراف", render: (row) => formatDateTime(row.check_out_at) },
    { key: "work_minutes", header: "ساعات العمل", render: (row) => row.work_minutes ? formatHours(row.work_minutes) : "-" },
    { key: "late_minutes", header: "دقائق التأخير", render: (row) => row.late_minutes || "-" },
    { key: "status", header: "الحالة", render: (row) => attendanceStatusLabels[row.status] },
  ];

  const attendanceTable = (
    <div className="grid gap-4">
      <div className="flex justify-end">
        <Button variant="secondary" onClick={exportReport} disabled={(!filteredEntries.length && !filteredOvertimeRequests.length) || !settings || hasInvalidDateRange}>تصدير تقرير الحضور والغياب</Button>
      </div>
      <RecordsTable data={hasInvalidDateRange ? [] : filteredEntries} columns={attendanceColumns} />
    </div>
  );

  const transactionsTable = (
    <RecordsTable<EmployeeTransaction>
      data={transactionRows}
      columns={[
        { key: "title", header: "العنوان" },
        { key: "from_employee_name", header: "من", render: (row) => row.from_employee_name ?? "-" },
        { key: "to_employee_name", header: "إلى", render: (row) => row.to_employee_name ?? "-" },
        { key: "status", header: "الحالة", render: (row) => <Badge tone={row.status === "done" ? "green" : "yellow"}>{transactionStatusLabels[row.status]}</Badge> },
        { key: "created_at", header: "التاريخ", render: (row) => formatDateTime(row.created_at) },
      ]}
    />
  );

  const requestColumns = (includeEmployeeName: boolean): Column<EmployeeRequest>[] => [
    ...(includeEmployeeName ? [{ key: "employee_name", header: "الموظف" }] : []),
    { key: "request_type", header: "النوع", render: (row) => requestTypeLabels[row.request_type] },
    { key: "title", header: "العنوان" },
    { key: "start_date", header: "من", render: (row) => row.start_date ?? "-" },
    { key: "end_date", header: "إلى", render: (row) => row.end_date ?? "-" },
    { key: "status", header: "الحالة", render: (row) => <Badge tone={row.status === "approved" ? "green" : row.status === "rejected" ? "red" : "yellow"}>{requestStatusLabels[row.status]}</Badge> },
    { key: "created_at", header: "تاريخ الإجراء", render: (row) => formatDateTime(row.created_at) },
  ];

  const requestsTable = (data: EmployeeRequest[]) => (
    <RecordsTable<EmployeeRequest> data={data} columns={requestColumns(selectedEmployeeId === allEmployeesValue)} />
  );

  const disciplinaryTable = (
    <RecordsTable<EmployeeDisciplinaryAction>
      data={hasInvalidDateRange ? [] : disciplinaryActions.filter((action) => (!startDate || action.action_date >= startDate) && (!endDate || action.action_date <= endDate))}
      columns={[
        ...(selectedEmployeeId === allEmployeesValue ? [{ key: "employee_name", header: "الموظف" }] : []),
        { key: "action_type", header: "النوع", render: (row) => disciplinaryActionTypeLabels[row.action_type] },
        { key: "title", header: "العنوان" },
        { key: "details", header: "التفاصيل" },
        { key: "action_date", header: "التاريخ", render: (row) => formatDate(row.action_date) },
        { key: "status", header: "الحالة", render: (row) => <Badge tone={row.status === "closed" ? "green" : row.status === "cancelled" ? "red" : "yellow"}>{disciplinaryStatusLabels[row.status]}</Badge> },
      ]}
    />
  );

  return (
    <DashboardLayout>
      <Card className="grid gap-5">
        <div className="grid gap-3 lg:grid-cols-3">
          <div className="grid gap-1 text-sm font-semibold text-zinc-700">
            <CardTitle>اختر الموظف</CardTitle>
            <Select value={selectedEmployeeId} onChange={(event) => setSelectedEmployeeId(event.target.value)}>
              <option value={allEmployeesValue}>جميع الموظفين</option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>{employee.name}</option>
              ))}
            </Select>
          </div>
          <Field label="من تاريخ">
            <Input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
          </Field>
          <Field label="إلى تاريخ">
            <Input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
          </Field>
        </div>

        {message ? <Alert tone="error">{message}</Alert> : null}
        {hasInvalidDateRange ? <Alert tone="error">تاريخ النهاية يجب أن يكون بعد تاريخ البداية</Alert> : null}

        {loading ? (
          <div className="grid min-h-52 place-items-center">
            <Spinner />
          </div>
        ) : (
          <Tabs
            tabs={[
              { label: "الحضور", value: "attendance", content: attendanceTable },
              { label: "سجل المعاملات", value: "transactions", content: transactionsTable },
              { label: "سجل الطلبات", value: "requests", content: requestsTable(hasInvalidDateRange ? [] : filteredRequests) },
              { label: "سجل الإجازات", value: "leaves", content: requestsTable(hasInvalidDateRange ? [] : filteredLeaveRequests) },
              { label: "سجل الإذونات", value: "permissions", content: requestsTable(hasInvalidDateRange ? [] : filteredPermissionRequests) },
              { label: "سجل الوقت الإضافي", value: "overtime", content: requestsTable(hasInvalidDateRange ? [] : filteredOvertimeRequests) },
              { label: "سجل الإنذارات", value: "warnings", content: disciplinaryTable },
            ]}
          />
        )}
      </Card>
    </DashboardLayout>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1 text-sm font-semibold text-zinc-700">
      {label}
      {children}
    </label>
  );
}

function RecordsTable<T extends { id: string | number }>({ data, columns }: { data: T[]; columns: Column<T>[] }) {
  const { page, setPage, totalPages, paginatedItems } = usePagination(data, 10);

  useEffect(() => {
    setPage(1);
  }, [data, setPage]);

  return (
    <div className="grid gap-3">
      <Table<T> data={paginatedItems} columns={columns} />
      {totalPages > 1 ? <Pagination page={page} totalPages={totalPages} onPageChange={setPage} /> : null}
    </div>
  );
}
