"use client";

import { useEffect, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Alert } from "@/components/ui/Alert";
import { attendanceService } from "@/services/attendance.service";
import type { Employee } from "@/types/attendance";
import { employeeSessionDataKey, employeeSessionEvent, employeeSessionKey } from "@/constants/session";

export function AccountLoginButton() {
  const [open, setOpen] = useState(false);
  const [loginCode, setLoginCode] = useState("");
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [message, setMessage] = useState("");

  function syncEmployee() {
    const employeeId = window.localStorage.getItem(employeeSessionKey);
    if (!employeeId) {
      setEmployee(null);
      return;
    }

    attendanceService.getEmployees()
      .then((employees) => {
        const nextEmployee = employees.find((item) => item.id === employeeId) ?? null;
        setEmployee(nextEmployee);
        if (nextEmployee) window.localStorage.setItem(employeeSessionDataKey, JSON.stringify(nextEmployee));
      })
      .catch(() => setEmployee(null));
  }

  async function login() {
    const nextEmployee = await attendanceService.getEmployeeByLoginCode(loginCode.trim());
    if (!nextEmployee) {
      setMessage("رقم الدخول غير صحيح");
      return;
    }

    window.localStorage.setItem(employeeSessionKey, nextEmployee.id);
    window.localStorage.setItem(employeeSessionDataKey, JSON.stringify(nextEmployee));
    window.dispatchEvent(new Event(employeeSessionEvent));
    setEmployee(nextEmployee);
    setMessage("");
    setOpen(false);
  }

  function logout() {
    window.localStorage.removeItem(employeeSessionKey);
    window.localStorage.removeItem(employeeSessionDataKey);
    window.dispatchEvent(new Event(employeeSessionEvent));
    setEmployee(null);
    setLoginCode("");
  }

  useEffect(() => {
    const timer = window.setTimeout(syncEmployee, 0);
    window.addEventListener(employeeSessionEvent, syncEmployee);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(employeeSessionEvent, syncEmployee);
    };
  }, []);

  return (
    <>
      <IconButton aria-label="الحساب" onClick={() => setOpen(true)}>
        <Avatar name={employee?.name ?? "الحساب"} />
      </IconButton>

      <Modal open={open} title="الحساب">
        <div className="grid gap-4">
          {message ? <Alert tone="error">{message}</Alert> : null}
          {employee ? (
            <div className="grid gap-3">
              <div className="flex items-center gap-3 rounded-xl bg-teal-50 p-3 text-teal-900">
                <Avatar name={employee.name} />
                <strong>{employee.name}</strong>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Info label="المسمى الوظيفي" value={employee.employee_type === "manager" ? employee.manager_title : employee.job_title} />
                <Info label="رقم الجوال" value={employee.mobile} />
                <Info label="رقم الهوية" value={employee.national_id} />
                <Info label="البريد" value={employee.email} />
                <Info label="تاريخ الميلاد" value={employee.birth_date} />
                <Info label="الجنس" value={employee.gender} />
                <Info label="الحالة الاجتماعية" value={employee.marital_status} />
                <Info label="الراتب الشهري" value={employee.monthly_salary ? `${employee.monthly_salary}` : null} />
                <Info label="رقم دخول الحساب" value={employee.login_code} />
                <Info label="الدوام" value={employee.work_template_name} />
              </div>
            </div>
          ) : (
            <Input value={loginCode} onChange={(event) => setLoginCode(event.target.value)} placeholder="رقم دخول الحساب" />
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>إلغاء</Button>
            {employee ? <Button variant="danger" onClick={logout}>تسجيل خروج</Button> : null}
            {!employee ? <Button onClick={login}>دخول</Button> : null}
          </div>
        </div>
      </Modal>
    </>
  );
}

function Info({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="rounded-xl border border-zinc-100 bg-zinc-50 p-3 text-sm">
      <span className="block text-xs text-zinc-500">{label}</span>
      <strong className="mt-1 block font-semibold text-zinc-950">{value || "-"}</strong>
    </div>
  );
}
