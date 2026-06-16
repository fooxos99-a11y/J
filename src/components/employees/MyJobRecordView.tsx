"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Card, CardTitle } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Spinner";
import { Table } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { useCurrentEmployeeState } from "@/hooks/useCurrentEmployee";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { attendanceService } from "@/services/attendance.service";
import { disciplinaryService } from "@/services/disciplinary.service";
import { transactionsService } from "@/services/transactions.service";
import type { AttendanceEntry, EmployeeRequest, EmployeeTransaction } from "@/types/attendance";
import type { EmployeeDisciplinaryAction } from "@/types/disciplinary";
import { formatHours } from "@/utils/attendance";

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
  rest: "يوم راحة",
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

function formatDateTime(value: string | null) {
  return value ? new Date(value).toLocaleString("ar-SA", { dateStyle: "medium", timeStyle: "short" }) : "-";
}

function formatDate(value: string | null) {
  return value ? new Date(`${value}T12:00:00`).toLocaleDateString("ar-SA", { dateStyle: "medium" }) : "-";
}

export function MyJobRecordView() {
  const { employee, loading: loadingEmployee } = useCurrentEmployeeState();
  const employeeId = employee?.id ?? "";
  const [entries, setEntries] = useState<AttendanceEntry[]>([]);
  const [requests, setRequests] = useState<EmployeeRequest[]>([]);
  const [assignedToMe, setAssignedToMe] = useState<EmployeeTransaction[]>([]);
  const [assignedByMe, setAssignedByMe] = useState<EmployeeTransaction[]>([]);
  const [disciplinaryActions, setDisciplinaryActions] = useState<EmployeeDisciplinaryAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const leaveRequests = useMemo(() => requests.filter((item) => item.request_type === "leave"), [requests]);
  const permissionRequests = useMemo(() => requests.filter((item) => item.request_type === "permission"), [requests]);
  const transactionRows = useMemo(
    () => [...assignedToMe, ...assignedByMe].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [assignedByMe, assignedToMe],
  );

  const loadRecord = useCallback(async () => {
    if (loadingEmployee) return;
    setLoading(true);
    setMessage("");
    if (!employeeId) {
      setLoading(false);
      return;
    }
    try {
      const [nextEntries, nextRequests, nextAssignedToMe, nextAssignedByMe, nextDisciplinaryActions] = await Promise.all([
        attendanceService.getAllEntries(employeeId),
        attendanceService.getEmployeeRequests(employeeId),
        transactionsService.getAssignedToMe(employeeId),
        transactionsService.getAssignedByMe(employeeId),
        disciplinaryService.getForEmployee(employeeId),
      ]);
      setEntries(nextEntries);
      setRequests(nextRequests);
      setAssignedToMe(nextAssignedToMe);
      setAssignedByMe(nextAssignedByMe);
      setDisciplinaryActions(nextDisciplinaryActions);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر تحميل السجل الوظيفي");
    } finally {
      setLoading(false);
    }
  }, [employeeId, loadingEmployee]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadRecord();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadRecord]);

  const attendanceTable = (
    <Table<AttendanceEntry>
      data={entries}
      columns={[
        { key: "work_date", header: "التاريخ", render: (row) => formatDate(row.work_date) },
        { key: "check_in_at", header: "الحضور", render: (row) => formatDateTime(row.check_in_at) },
        { key: "check_out_at", header: "الانصراف", render: (row) => formatDateTime(row.check_out_at) },
        { key: "work_minutes", header: "ساعات العمل", render: (row) => row.work_minutes ? formatHours(row.work_minutes) : "-" },
        { key: "late_minutes", header: "دقائق التأخير", render: (row) => row.late_minutes || "-" },
        { key: "status", header: "الحالة", render: (row) => attendanceStatusLabels[row.status] },
      ]}
    />
  );

  const transactionsTable = (
    <Table<EmployeeTransaction>
      data={transactionRows}
      columns={[
        { key: "title", header: "العنوان" },
        { key: "from_employee_name", header: "من", render: (row) => row.from_employee_name ?? "-" },
        { key: "to_employee_name", header: "إلى", render: (row) => row.to_employee_name ?? "-" },
        { key: "details", header: "التفاصيل" },
        { key: "status", header: "الحالة", render: (row) => <Badge tone={row.status === "done" ? "green" : "yellow"}>{transactionStatusLabels[row.status]}</Badge> },
        { key: "created_at", header: "التاريخ", render: (row) => formatDateTime(row.created_at) },
      ]}
    />
  );

  const requestsTable = (data: EmployeeRequest[]) => (
    <Table<EmployeeRequest>
      data={data}
      columns={[
        { key: "request_type", header: "النوع", render: (row) => requestTypeLabels[row.request_type] },
        { key: "title", header: "العنوان" },
        { key: "details", header: "التفاصيل" },
        { key: "start_date", header: "من", render: (row) => row.overtime_date ?? row.start_date ?? "-" },
        { key: "end_date", header: "إلى", render: (row) => row.overtime_date ?? row.end_date ?? "-" },
        { key: "status", header: "الحالة", render: (row) => <Badge tone={row.status === "approved" ? "green" : row.status === "rejected" ? "red" : "yellow"}>{requestStatusLabels[row.status]}</Badge> },
        { key: "created_at", header: "تاريخ الإجراء", render: (row) => formatDateTime(row.created_at) },
      ]}
    />
  );

  const disciplinaryTable = (
    <Table<EmployeeDisciplinaryAction>
      data={disciplinaryActions}
      columns={[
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
        <CardTitle>السجل الوظيفي{employee?.name ? ` - ${employee.name}` : ""}</CardTitle>
        {!employeeId && !loadingEmployee ? <Alert tone="warning">سجل الدخول من أيقونة الحساب لعرض سجلك الوظيفي.</Alert> : null}
        {message ? <Alert tone="error">{message}</Alert> : null}

        {loading || loadingEmployee ? (
          <div className="grid min-h-52 place-items-center">
            <Spinner />
          </div>
        ) : employeeId ? (
          <Tabs
            tabs={[
              { label: "الحضور", value: "attendance", content: attendanceTable },
              { label: "سجل المعاملات", value: "transactions", content: transactionsTable },
              { label: "سجل الطلبات", value: "requests", content: requestsTable(requests) },
              { label: "سجل الإجازات", value: "leaves", content: requestsTable(leaveRequests) },
              { label: "سجل الإذونات", value: "permissions", content: requestsTable(permissionRequests) },
              { label: "سجل الإنذارات", value: "warnings", content: disciplinaryTable },
            ]}
          />
        ) : null}
      </Card>
    </DashboardLayout>
  );
}
