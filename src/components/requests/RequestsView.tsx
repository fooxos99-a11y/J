"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { Table } from "@/components/ui/Table";
import { Textarea } from "@/components/ui/Textarea";
import { TimeField } from "@/components/ui/TimeField";
import { FinanceRequestForm } from "@/components/finance/FinanceRequestForm";
import { FinanceStatusBadge } from "@/components/finance/FinanceStatusBadge";
import { financePriorityLabels, financeRequestTypeLabels } from "@/constants/finance";
import { useCurrentEmployeeState } from "@/hooks/useCurrentEmployee";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { attendanceService } from "@/services/attendance.service";
import { financeService } from "@/services/finance.service";
import type { AttendanceSettings, EmployeeRequest, EmployeeRequestType } from "@/types/attendance";
import type { FinanceRequest } from "@/types/finance";

const baseRequestTypes: Array<{ label: string; value: EmployeeRequestType }> = [
  { label: "إجازة", value: "leave" },
  { label: "استئذان", value: "permission" },
  { label: "طلب مالي", value: "financial" },
  { label: "طلب عام", value: "general" },
];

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

function timeToMinutes(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return 0;
  return hours * 60 + minutes;
}

function getMinutesBetweenTimes(start: string, end: string) {
  return Math.max(0, timeToMinutes(end) - timeToMinutes(start));
}

export function RequestsView() {
  const { employee, loading: loadingEmployee } = useCurrentEmployeeState();
  const employeeId = employee?.id ?? "";
  const [requests, setRequests] = useState<EmployeeRequest[]>([]);
  const [financeRequests, setFinanceRequests] = useState<FinanceRequest[]>([]);
  const [settings, setSettings] = useState<AttendanceSettings | null>(null);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [requestType, setRequestType] = useState<EmployeeRequestType>("leave");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [permissionStartTime, setPermissionStartTime] = useState("");
  const [permissionEndTime, setPermissionEndTime] = useState("");
  const [permissionMinutes, setPermissionMinutes] = useState(30);
  const [overtimeDate, setOvertimeDate] = useState("");
  const [overtimeStartTime, setOvertimeStartTime] = useState("17:00");
  const [overtimeEndTime, setOvertimeEndTime] = useState("18:00");
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "error">("success");

  const needsDates = requestType === "leave" || requestType === "permission";
  const isFinanceRequest = requestType === "financial";
  const isOvertimeRequest = requestType === "overtime";
  const overtimeMinutes = getMinutesBetweenTimes(overtimeStartTime, overtimeEndTime);
  const requestTypes = useMemo(
    () => settings?.overtime_enabled
      ? [...baseRequestTypes.slice(0, 2), { label: "طلب وقت إضافي", value: "overtime" as const }, ...baseRequestTypes.slice(2)]
      : baseRequestTypes,
    [settings?.overtime_enabled],
  );

  const loadRequests = useCallback(async () => {
    if (loadingEmployee) return;
    setLoadingRequests(true);
    setRequests([]);
    setFinanceRequests([]);
    if (!employeeId) {
      setLoadingRequests(false);
      return;
    }

    try {
      const [nextRequests, nextFinanceRequests, nextSettings] = await Promise.all([
        attendanceService.getEmployeeRequests(employeeId),
        financeService.getMyRequests(employeeId),
        attendanceService.getSettings(),
      ]);
      setRequests(nextRequests);
      setFinanceRequests(nextFinanceRequests);
      setSettings(nextSettings);
      if (!nextSettings.overtime_enabled && requestType === "overtime") setRequestType("leave");
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر تحميل الطلبات");
    } finally {
      setLoadingRequests(false);
    }
  }, [employeeId, loadingEmployee, requestType]);

  async function submitRequest() {
    if (!employeeId) {
      setMessageTone("error");
      setMessage("سجل الدخول من أيقونة الحساب");
      return;
    }
    if (!title.trim() || !details.trim()) {
      setMessageTone("error");
      setMessage("عنوان الطلب والتفاصيل مطلوبة");
      return;
    }
    if (isFinanceRequest) return;
    if (needsDates && (!startDate || !endDate)) {
      setMessageTone("error");
      setMessage("تاريخ البداية والنهاية مطلوبة");
      return;
    }
    if (needsDates && endDate < startDate) {
      setMessageTone("error");
      setMessage("تاريخ النهاية يجب أن يكون بعد البداية");
      return;
    }
    if (requestType === "permission" && (!permissionStartTime || !permissionEndTime || permissionEndTime <= permissionStartTime)) {
      setMessageTone("error");
      setMessage("وقت بداية ونهاية الاستئذان مطلوبان وبترتيب صحيح");
      return;
    }
    if (isOvertimeRequest && (!settings?.overtime_enabled || !overtimeDate || !overtimeStartTime || !overtimeEndTime || overtimeEndTime <= overtimeStartTime)) {
      setMessageTone("error");
      setMessage("وقت بداية ونهاية الوقت الإضافي مطلوبان وبترتيب صحيح");
      return;
    }
    if (isOvertimeRequest && settings && (overtimeMinutes < settings.overtime_min_minutes || overtimeMinutes > settings.overtime_max_minutes)) {
      setMessageTone("error");
      setMessage(`مدة الوقت الإضافي يجب أن تكون بين ${settings.overtime_min_minutes} و ${settings.overtime_max_minutes} دقيقة`);
      return;
    }

    try {
      await attendanceService.saveEmployeeRequest({
        employee_id: employeeId,
        request_type: requestType,
        title: title.trim(),
        details: details.trim(),
        start_date: needsDates ? startDate : null,
        end_date: needsDates ? endDate : null,
        permission_start_time: requestType === "permission" ? permissionStartTime : null,
        permission_end_time: requestType === "permission" ? permissionEndTime : null,
        permission_minutes: requestType === "permission" ? permissionMinutes : null,
        overtime_date: isOvertimeRequest ? overtimeDate : null,
        overtime_start_time: isOvertimeRequest ? overtimeStartTime : null,
        overtime_end_time: isOvertimeRequest ? overtimeEndTime : null,
        overtime_minutes: isOvertimeRequest ? overtimeMinutes : null,
        status: "pending",
      });
      setTitle("");
      setDetails("");
      setStartDate("");
      setEndDate("");
      setPermissionStartTime("");
      setPermissionEndTime("");
      setPermissionMinutes(30);
      setOvertimeDate("");
      setOvertimeStartTime("17:00");
      setOvertimeEndTime("18:00");
      setMessageTone("success");
      setMessage("تم إرسال الطلب");
      await loadRequests();
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر إرسال الطلب");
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
      <div className="grid gap-5">
        {loadingEmployee ? (
          <Card className="grid min-h-52 place-items-center">
            <Spinner />
          </Card>
        ) : (
          <>
            <Card className="grid gap-4">
              <CardTitle>تقديم طلب</CardTitle>
              {message ? <Alert tone={messageTone}>{message}</Alert> : null}
              {!employeeId ? <Alert tone="warning">سجل الدخول من أيقونة الحساب.</Alert> : null}

              <div className="grid gap-3 md:grid-cols-2">
                <Field label="نوع الطلب">
                  <Select value={requestType} onChange={(event) => setRequestType(event.target.value as EmployeeRequestType)}>
                    {requestTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </Select>
                </Field>
                {!isFinanceRequest ? (
                  <Field label="عنوان الطلب">
                    <Input value={title} onChange={(event) => setTitle(event.target.value)} />
                  </Field>
                ) : null}
              </div>

              {isFinanceRequest ? (
                <FinanceRequestForm employee={employee} onSaved={loadRequests} />
              ) : (
                <>
                  {needsDates ? (
                    <div className="grid gap-3 md:grid-cols-3">
                      <Field label="من تاريخ">
                        <Input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
                      </Field>
                      <Field label="إلى تاريخ">
                        <Input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
                      </Field>
                      {requestType === "permission" ? (
                        <Field label="دقائق الاستئذان">
                          <Input type="number" value={permissionMinutes} onChange={(event) => setPermissionMinutes(Number(event.target.value))} />
                        </Field>
                      ) : null}
                    </div>
                  ) : null}

                  {requestType === "permission" ? (
                    <div className="grid gap-3 md:grid-cols-2">
                      <Field label="بداية الاستئذان">
                        <Input type="time" value={permissionStartTime} onChange={(event) => setPermissionStartTime(event.target.value)} />
                      </Field>
                      <Field label="نهاية الاستئذان">
                        <Input type="time" value={permissionEndTime} onChange={(event) => setPermissionEndTime(event.target.value)} />
                      </Field>
                    </div>
                  ) : null}

                  {isOvertimeRequest ? (
                    <div className="grid gap-3 md:grid-cols-3">
                      <Field label="التاريخ">
                        <Input type="date" value={overtimeDate} onChange={(event) => setOvertimeDate(event.target.value)} />
                      </Field>
                      <Field label="من">
                        <TimeField value={overtimeStartTime} onChange={setOvertimeStartTime} />
                      </Field>
                      <Field label="إلى">
                        <TimeField value={overtimeEndTime} onChange={setOvertimeEndTime} />
                      </Field>
                    </div>
                  ) : null}

                  <Field label="تفاصيل الطلب">
                    <Textarea value={details} onChange={(event) => setDetails(event.target.value)} />
                  </Field>

                  <div className="flex justify-end">
                    <Button onClick={submitRequest}>إرسال</Button>
                  </div>
                </>
              )}
            </Card>

            <Card className="grid gap-4">
              <CardTitle>سجل الطلبات</CardTitle>
              {loadingRequests ? (
                <div className="grid min-h-32 place-items-center">
                  <Spinner />
                </div>
              ) : (
                <Table<EmployeeRequest>
                  data={requests}
                  columns={[
                    { key: "request_type", header: "النوع", render: (row) => typeLabels[row.request_type] },
                    { key: "title", header: "العنوان" },
                    { key: "start_date", header: "من", render: (row) => row.overtime_date ?? row.start_date ?? "-" },
                    { key: "end_date", header: "إلى", render: (row) => row.overtime_date ?? row.end_date ?? "-" },
                    { key: "status", header: "الحالة", render: (row) => statusLabels[row.status] },
                  ]}
                />
              )}
            </Card>

            {financeRequests.length ? (
              <Card className="grid gap-4">
                <CardTitle>طلبات الصرف</CardTitle>
                <Table<FinanceRequest>
                  data={financeRequests}
                  columns={[
                    { key: "title", header: "العنوان" },
                    { key: "request_type", header: "النوع", render: (row) => financeRequestTypeLabels[row.request_type] },
                    { key: "amount_requested", header: "المبلغ", render: (row) => `${row.amount_requested} ريال` },
                    { key: "priority", header: "الأولوية", render: (row) => financePriorityLabels[row.priority] },
                    { key: "request_date", header: "التاريخ" },
                    { key: "status", header: "الحالة", render: (row) => <FinanceStatusBadge status={row.status} /> },
                  ]}
                />
              </Card>
            ) : null}
          </>
        )}
      </div>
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
