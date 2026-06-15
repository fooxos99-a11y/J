"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import { Table } from "@/components/ui/Table";
import { Textarea } from "@/components/ui/Textarea";
import { FinanceStatCard } from "@/components/finance/FinanceStatCard";
import { FinanceStatusBadge } from "@/components/finance/FinanceStatusBadge";
import { useCurrentEmployeeState } from "@/hooks/useCurrentEmployee";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { attendanceService } from "@/services/attendance.service";
import { financeService } from "@/services/finance.service";
import type { Employee } from "@/types/attendance";
import type { FinanceRequest } from "@/types/finance";

function formatMoney(value: number | null | undefined) {
  return new Intl.NumberFormat("ar-SA", { style: "currency", currency: "SAR" }).format(value ?? 0);
}

function formatDate(value: string | null | undefined) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("ar-SA");
}

type FinanceViewMode = "manager" | "accountant" | "ledger" | "all";

export function FinanceView({ mode = "all" }: { mode?: FinanceViewMode }) {
  const { employee, loading: loadingEmployee } = useCurrentEmployeeState();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [managerRequests, setManagerRequests] = useState<FinanceRequest[]>([]);
  const [accountantRequests, setAccountantRequests] = useState<FinanceRequest[]>([]);
  const [ledgerRequests, setLedgerRequests] = useState<FinanceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "error">("success");
  const [managerNotes, setManagerNotes] = useState<Record<string, string>>({});
  const [paymentAmount, setPaymentAmount] = useState<Record<string, string>>({});
  const [paymentNotes, setPaymentNotes] = useState<Record<string, string>>({});
  const [paymentFiles, setPaymentFiles] = useState<Record<string, File[]>>({});

  const employeeId = employee?.id ?? "";
  const allowedSections = employee?.allowed_sections?.length ? employee.allowed_sections : ["data"];
  const isManager = Boolean(employeeId && (employee?.employee_type === "manager" || employees.some((item) => item.manager_id === employeeId)));
  const canUseAccounting = allowedSections.includes("accounting");
  const canAccess = mode === "manager" ? isManager : mode === "accountant" || mode === "ledger" ? canUseAccounting : isManager || canUseAccounting;
  const stats = useMemo(() => financeService.getDashboardStats(accountantRequests), [accountantRequests]);

  const loadData = useCallback(async () => {
    if (loadingEmployee) return;
    setLoading(true);
    try {
      const nextEmployees = await attendanceService.getEmployees();
      setEmployees(nextEmployees);

      if (!employeeId || !employee) {
        setManagerRequests([]);
        setAccountantRequests([]);
        setLedgerRequests([]);
        return;
      }

      const [managed, accounting, ledger] = await Promise.all([
        mode === "manager" || mode === "all" ? financeService.getManagerRequests(employeeId, nextEmployees) : Promise.resolve([]),
        mode === "accountant" || mode === "all" ? financeService.getAccountantRequests(nextEmployees) : Promise.resolve([]),
        mode === "ledger" ? financeService.getLedgerRequests(nextEmployees) : Promise.resolve([]),
      ]);
      setManagerRequests(nextEmployees.some((item) => item.manager_id === employeeId) ? managed : []);
      setAccountantRequests(employee.allowed_sections?.includes("accounting") ? accounting : []);
      setLedgerRequests(employee.allowed_sections?.includes("accounting") ? ledger : []);
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر تحميل طلبات الصرف");
    } finally {
      setLoading(false);
    }
  }, [employee, employeeId, loadingEmployee, mode]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadData]);

  async function managerAction(row: FinanceRequest, status: "approved" | "rejected" | "needs_changes") {
    if (!employeeId) return;
    try {
      await financeService.updateStatus(row.id, status, employeeId, managerNotes[row.id]);
      setMessageTone("success");
      setMessage(status === "approved" ? "تم اعتماد الطلب" : status === "rejected" ? "تم رفض الطلب" : "تم طلب تعديل");
      await loadData();
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر تحديث الطلب");
    }
  }

  async function startDisbursement(row: FinanceRequest) {
    if (!employeeId) return;
    try {
      await financeService.updateStatus(row.id, "in_disbursement", employeeId, paymentNotes[row.id]);
      setMessageTone("success");
      setMessage("تم تحويل الطلب إلى قيد الصرف");
      await loadData();
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر تحديث الطلب");
    }
  }

  async function payRequest(row: FinanceRequest) {
    if (!employeeId) return;
    const amount = Number(paymentAmount[row.id] || row.amount_requested);
    if (!amount || amount <= 0) {
      setMessageTone("error");
      setMessage("أدخل المبلغ المصروف الفعلي");
      return;
    }

    try {
      await financeService.payRequest(row.id, employeeId, amount, paymentNotes[row.id] ?? "", paymentFiles[row.id] ?? []);
      setMessageTone("success");
      setMessage("تم إغلاق الطلب كمدفوع");
      await loadData();
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر تنفيذ الصرف");
    }
  }

  const managerRequestsTable = (
    <Table<FinanceRequest>
      data={managerRequests}
      columns={[
        { key: "employee_name", header: "الموظف", render: (row) => row.employee_name ?? "-" },
        { key: "title", header: "العنوان" },
        { key: "amount_requested", header: "المبلغ", render: (row) => formatMoney(row.amount_requested) },
        { key: "status", header: "الحالة", render: (row) => <FinanceStatusBadge status={row.status} /> },
        {
          key: "actions",
          header: "الإجراء",
          render: (row) => row.status === "pending_approval" ? (
            <div className="grid min-w-64 gap-2">
              <Textarea value={managerNotes[row.id] ?? ""} onChange={(event) => setManagerNotes((current) => ({ ...current, [row.id]: event.target.value }))} />
              <div className="flex flex-wrap gap-2">
                <Button className="min-h-9 px-3" onClick={() => managerAction(row, "approved")}>اعتماد</Button>
                <Button className="min-h-9 px-3" variant="secondary" onClick={() => managerAction(row, "needs_changes")}>تعديل</Button>
                <Button className="min-h-9 px-3" variant="danger" onClick={() => managerAction(row, "rejected")}>رفض</Button>
              </div>
            </div>
          ) : "-",
        },
      ]}
    />
  );

  const accountantRequestsTable = (
    <Table<FinanceRequest>
      data={accountantRequests}
      columns={[
        { key: "employee_name", header: "الموظف", render: (row) => row.employee_name ?? "-" },
        { key: "title", header: "العنوان" },
        { key: "amount_requested", header: "المطلوب", render: (row) => formatMoney(row.amount_requested) },
        { key: "amount_paid", header: "المصروف", render: (row) => formatMoney(row.amount_paid) },
        { key: "status", header: "الحالة", render: (row) => <FinanceStatusBadge status={row.status} /> },
        {
          key: "actions",
          header: "الإجراء",
          render: (row) => row.status === "paid" ? "-" : (
            <div className="grid min-w-72 gap-2">
              <Input type="number" min="0" placeholder="المبلغ المصروف" value={paymentAmount[row.id] ?? ""} onChange={(event) => setPaymentAmount((current) => ({ ...current, [row.id]: event.target.value }))} />
              <Textarea value={paymentNotes[row.id] ?? ""} onChange={(event) => setPaymentNotes((current) => ({ ...current, [row.id]: event.target.value }))} />
              <Input type="file" multiple onChange={(event) => setPaymentFiles((current) => ({ ...current, [row.id]: Array.from(event.target.files ?? []) }))} />
              <div className="flex flex-wrap gap-2">
                {row.status === "approved" ? <Button className="min-h-9 px-3" variant="secondary" onClick={() => startDisbursement(row)}>بدء الصرف</Button> : null}
                <Button className="min-h-9 px-3" onClick={() => payRequest(row)}>تم الصرف</Button>
              </div>
            </div>
          ),
        },
      ]}
    />
  );

  const ledgerTable = (
    <Table<FinanceRequest>
      data={ledgerRequests}
      columns={[
        { key: "employee_name", header: "الموظف", render: (row) => row.employee_name ?? "-" },
        { key: "manager_name", header: "اعتمد/رفض بواسطة", render: (row) => row.manager_name ?? "-" },
        { key: "accountant_name", header: "صرف بواسطة", render: (row) => row.accountant_name ?? "-" },
        { key: "title", header: "العنوان" },
        { key: "amount_requested", header: "المطلوب", render: (row) => formatMoney(row.amount_requested) },
        { key: "amount_paid", header: "المصروف", render: (row) => formatMoney(row.amount_paid) },
        { key: "request_date", header: "تاريخ الطلب", render: (row) => formatDate(row.request_date) },
        { key: "status", header: "الحالة", render: (row) => <FinanceStatusBadge status={row.status} /> },
      ]}
    />
  );

  return (
    <DashboardLayout>
      <div className="grid gap-5">
        {message ? <Alert tone={messageTone}>{message}</Alert> : null}
        {loadingEmployee || loading ? (
          <Card className="grid min-h-52 place-items-center">
            <Spinner />
          </Card>
        ) : !canAccess ? (
          <Card>
            <Alert tone="warning">لا تملك صلاحية الوصول لهذه الصفحة</Alert>
          </Card>
        ) : (
          <>
            {mode === "manager" || mode === "all" ? (
              <Card className="grid gap-4">
                <CardTitle>اعتمادات الصرف</CardTitle>
                {managerRequestsTable}
              </Card>
            ) : null}
            {mode === "accountant" || mode === "all" ? (
              <div className="grid gap-5">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <FinanceStatCard label="إجمالي الطلبات" value={stats.totalRequests} />
                  <FinanceStatCard label="بانتظار الاعتماد" value={stats.pendingApproval} />
                  <FinanceStatCard label="قيد الصرف" value={stats.inDisbursement} />
                  <FinanceStatCard label="إجمالي المصروف" value={formatMoney(stats.totalPaid)} />
                  <FinanceStatCard label="المبالغ المعلقة" value={formatMoney(stats.totalPending)} />
                  <FinanceStatCard label="المعتمدة" value={stats.approved} />
                  <FinanceStatCard label="المرفوضة" value={stats.rejected} />
                  <FinanceStatCard label="المنتهية" value={stats.paid} />
                </div>
                <Card className="grid gap-4">
                  <CardTitle>طلبات تحتاج إجراء</CardTitle>
                  {accountantRequestsTable}
                </Card>
              </div>
            ) : null}
            {mode === "ledger" ? (
              <Card className="grid gap-4">
                <CardTitle>سجل المصروفات</CardTitle>
                {ledgerTable}
              </Card>
            ) : null}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
