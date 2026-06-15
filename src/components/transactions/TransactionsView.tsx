"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { Table } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { Textarea } from "@/components/ui/Textarea";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { useCurrentEmployeeState } from "@/hooks/useCurrentEmployee";
import { attendanceService } from "@/services/attendance.service";
import { transactionsService } from "@/services/transactions.service";
import type { Employee, EmployeeTransaction } from "@/types/attendance";

const statusLabels = {
  pending: "قيد التنفيذ",
  done: "منجزة",
};

function formatDate(value: string) {
  return new Date(value).toLocaleString("ar-SA", { dateStyle: "medium", timeStyle: "short" });
}

function statusBadge(row: EmployeeTransaction) {
  return <Badge tone={row.status === "done" ? "green" : "yellow"}>{statusLabels[row.status]}</Badge>;
}

export function TransactionsView() {
  const { employee, loading: loadingEmployee } = useCurrentEmployeeState();
  const employeeId = employee?.id ?? "";
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [assignedToMe, setAssignedToMe] = useState<EmployeeTransaction[]>([]);
  const [assignedByMe, setAssignedByMe] = useState<EmployeeTransaction[]>([]);
  const [loadingTransactions, setLoadingTransactions] = useState(true);
  const [toEmployeeId, setToEmployeeId] = useState("");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "error" | "warning">("success");

  const availableEmployees = useMemo(
    () => employees.filter((item) => item.id !== employeeId),
    [employeeId, employees],
  );

  const loadTransactions = useCallback(async () => {
    if (loadingEmployee) return;
    setLoadingTransactions(true);
    setAssignedToMe([]);
    setAssignedByMe([]);

    try {
      const nextEmployees = await attendanceService.getEmployees();
      setEmployees(nextEmployees);
      if (!toEmployeeId) {
        setToEmployeeId(nextEmployees.find((item) => item.id !== employeeId)?.id ?? "");
      }
      if (!employeeId) return;

      const [toMe, byMe] = await Promise.all([
        transactionsService.getAssignedToMe(employeeId),
        transactionsService.getAssignedByMe(employeeId),
      ]);
      setAssignedToMe(toMe);
      setAssignedByMe(byMe);
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر تحميل المعاملات");
    } finally {
      setLoadingTransactions(false);
    }
  }, [employeeId, loadingEmployee, toEmployeeId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadTransactions();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadTransactions]);

  async function submitTransaction() {
    if (!employeeId) {
      setMessageTone("error");
      setMessage("سجل الدخول من أيقونة الحساب");
      return;
    }
    if (!toEmployeeId) {
      setMessageTone("error");
      setMessage("اختر الموظف");
      return;
    }
    if (!title.trim() || !details.trim()) {
      setMessageTone("error");
      setMessage("عنوان المعاملة والتفاصيل مطلوبة");
      return;
    }

    try {
      await transactionsService.createTransaction({
        from_employee_id: employeeId,
        to_employee_id: toEmployeeId,
        title: title.trim(),
        details: details.trim(),
      });
      setTitle("");
      setDetails("");
      setMessageTone("success");
      setMessage("تم إرسال المعاملة");
      await loadTransactions();
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر إرسال المعاملة");
    }
  }

  async function completeTransaction(row: EmployeeTransaction) {
    try {
      const updated = await transactionsService.updateStatus(row.id, "done");
      setAssignedToMe((current) => current.map((item) => (item.id === row.id ? { ...item, ...updated, from_employee_name: row.from_employee_name, to_employee_name: row.to_employee_name } : item)));
      setMessageTone("success");
      setMessage("تم إنجاز المعاملة");
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر إنجاز المعاملة");
    }
  }

  const assignedToMeTable = (
    <Table<EmployeeTransaction>
      data={assignedToMe}
      columns={[
        { key: "title", header: "العنوان" },
        { key: "from_employee_name", header: "من" },
        { key: "details", header: "التفاصيل" },
        { key: "created_at", header: "التاريخ", render: (row) => formatDate(row.created_at) },
        { key: "status", header: "الحالة", render: statusBadge },
        {
          key: "actions",
          header: "",
          render: (row) => row.status === "pending" ? (
            <Button className="min-h-9 px-3" onClick={() => void completeTransaction(row)}>إنجاز</Button>
          ) : "-",
        },
      ]}
    />
  );

  const assignedByMeTable = (
    <Table<EmployeeTransaction>
      data={assignedByMe}
      columns={[
        { key: "title", header: "العنوان" },
        { key: "to_employee_name", header: "إلى" },
        { key: "details", header: "التفاصيل" },
        { key: "created_at", header: "التاريخ", render: (row) => formatDate(row.created_at) },
        { key: "status", header: "الحالة", render: statusBadge },
      ]}
    />
  );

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
          <CardTitle>إسناد معاملة</CardTitle>
          {message ? <Alert tone={messageTone}>{message}</Alert> : null}
          {!employeeId ? <Alert tone="warning">سجل الدخول من أيقونة الحساب.</Alert> : null}

          <div className="grid gap-3 md:grid-cols-2">
            <Field label="الموظف">
              <Select value={toEmployeeId} onChange={(event) => setToEmployeeId(event.target.value)}>
                {availableEmployees.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </Select>
            </Field>
            <Field label="عنوان المعاملة">
              <Input value={title} onChange={(event) => setTitle(event.target.value)} />
            </Field>
          </div>

          <Field label="تفاصيل المعاملة">
            <Textarea value={details} onChange={(event) => setDetails(event.target.value)} />
          </Field>

          <div className="flex justify-end">
            <Button onClick={submitTransaction}>إرسال</Button>
          </div>
        </Card>

        <Card className="grid gap-4">
          <CardTitle>سجل المعاملات</CardTitle>
          {loadingTransactions ? (
            <div className="grid min-h-32 place-items-center">
              <Spinner />
            </div>
          ) : (
            <Tabs
              tabs={[
                { label: "المعاملات الموكلة إلي", value: "to-me", content: assignedToMeTable },
                { label: "المعاملات الموكلة إلى موظف", value: "by-me", content: assignedByMeTable },
              ]}
            />
          )}
        </Card>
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

