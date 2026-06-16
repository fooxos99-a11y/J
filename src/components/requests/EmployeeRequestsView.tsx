"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Table } from "@/components/ui/Table";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { attendanceService } from "@/services/attendance.service";
import type { AttendanceSettings, EmployeeRequest, EmployeeRequestType, PermissionRequest } from "@/types/attendance";

const typeLabels: Record<EmployeeRequestType, string> = {
  leave: "إجازة",
  permission: "استئذان",
  overtime: "طلب وقت إضافي",
  financial: "طلب مالي",
  general: "طلب عام",
};

const statusLabels = {
  pending: "قيد المراجعة",
  approved: "مقبول",
  rejected: "مرفوض",
};

function formatRequestTime(request: EmployeeRequest) {
  if (request.request_type === "permission" && request.permission_start_time && request.permission_end_time) {
    return `${request.permission_start_time} - ${request.permission_end_time}`;
  }
  if (request.request_type === "overtime" && request.overtime_start_time && request.overtime_end_time) {
    return `${request.overtime_start_time} - ${request.overtime_end_time}`;
  }
  return "-";
}

function formatRequestDate(request: EmployeeRequest) {
  return request.overtime_date ?? request.start_date ?? "-";
}

function formatRequestMinutes(request: EmployeeRequest) {
  return request.overtime_minutes ?? request.permission_minutes ?? "-";
}

export function EmployeeRequestsView() {
  const [requests, setRequests] = useState<EmployeeRequest[]>([]);
  const [settings, setSettings] = useState<AttendanceSettings | null>(null);
  const [permissionRequests, setPermissionRequests] = useState<PermissionRequest[]>([]);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "error">("success");

  const loadRequests = useCallback(async () => {
    try {
      const [nextRequests, nextSettings] = await Promise.all([
        attendanceService.getAllEmployeeRequests(),
        attendanceService.getSettings(),
      ]);
      const employeeIds = Array.from(new Set(nextRequests.map((request) => request.employee_id)));
      setRequests(nextRequests);
      setSettings(nextSettings);
      setPermissionRequests(await attendanceService.getPermissionRequestsForEmployees(employeeIds));
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر تحميل طلبات الموظفين");
    }
  }, []);

  function getPermissionWarning(request: EmployeeRequest) {
    if (!settings || request.request_type !== "permission" || !request.start_date) return "";
    const month = request.start_date.slice(0, 7);
    const usedMinutes = permissionRequests
      .filter((permission) => permission.employee_id === request.employee_id && permission.permission_date.startsWith(month))
      .reduce((total, permission) => total + permission.minutes, 0);
    const remaining = settings.monthly_permission_limit - usedMinutes;
    if (remaining >= (request.permission_minutes ?? 0)) return "";
    return `دقائق استئذانه منتهية. المتبقي ${Math.max(0, remaining)} دقيقة، والزائد ${Math.max(0, (request.permission_minutes ?? 0) - Math.max(0, remaining))} دقيقة.`;
  }

  async function updateStatus(request: EmployeeRequest, status: "approved" | "rejected") {
    try {
      await attendanceService.updateEmployeeRequestStatus(request, status);
      setMessageTone("success");
      setMessage(status === "approved" ? "تم قبول الطلب" : "تم رفض الطلب");
      await loadRequests();
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر تحديث الطلب");
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadRequests();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadRequests]);

  return (
    <DashboardLayout>
      <Card className="grid gap-4">
        <CardTitle>طلبات الموظفين</CardTitle>
        {message ? <Alert tone={messageTone}>{message}</Alert> : null}
        <Table<EmployeeRequest>
          data={requests}
          columns={[
            { key: "employee_name", header: "الموظف", render: (row) => row.employee_name ?? "-" },
            { key: "request_type", header: "النوع", render: (row) => typeLabels[row.request_type] },
            { key: "title", header: "العنوان" },
            { key: "details", header: "التفاصيل" },
            { key: "start_date", header: "التاريخ", render: formatRequestDate },
            { key: "permission_time", header: "الوقت", render: formatRequestTime },
            { key: "permission_minutes", header: "الدقائق", render: formatRequestMinutes },
            { key: "permission_balance", header: "الرصيد", render: (row) => getPermissionWarning(row) || "-" },
            { key: "status", header: "الحالة", render: (row) => statusLabels[row.status] },
            {
              key: "actions",
              header: "الإجراء",
              render: (row) => row.status === "pending" ? (
                <div className="flex gap-2">
                  <Button className="min-h-9 px-3" onClick={() => updateStatus(row, "approved")}>قبول</Button>
                  <Button className="min-h-9 px-3" variant="danger" onClick={() => updateStatus(row, "rejected")}>رفض</Button>
                </div>
              ) : "-",
            },
          ]}
        />
      </Card>
    </DashboardLayout>
  );
}
