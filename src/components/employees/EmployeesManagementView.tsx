"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { TextAction } from "@/components/ui/TextAction";
import { DisciplinaryActionModal } from "@/components/employees/DisciplinaryActionModal";
import { sidebarGroups } from "@/constants/navigation";
import { useCurrentEmployeeState } from "@/hooks/useCurrentEmployee";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { attendanceService } from "@/services/attendance.service";
import type { Employee, WorkPeriod } from "@/types/attendance";

const emptyEmployee: Partial<Employee> = {
  name: "",
  job_title: "",
  mobile: "",
  national_id: "",
  email: "",
  birth_date: "",
  gender: "",
  marital_status: "",
  monthly_salary: null,
  login_code: "",
  work_template_name: "",
  allowed_sections: ["data"],
  manager_id: null,
  employee_type: "employee",
  manager_title: null,
};

const genders = ["ذكر", "أنثى"];
const maritalStatuses = ["أعزب", "متزوج", "مطلق", "أرمل"];
const permissionSections = sidebarGroups.map((group) => ({ label: group.title, value: group.key, items: group.items }));
const allSections = permissionSections.flatMap((section) => [section.value, ...section.items.map((item) => item.href)]);

export function EmployeesManagementView() {
  const { employee: currentEmployee } = useCurrentEmployeeState();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [periods, setPeriods] = useState<WorkPeriod[]>([]);
  const [employee, setEmployee] = useState<Partial<Employee>>(emptyEmployee);
  const [disciplinaryEmployee, setDisciplinaryEmployee] = useState<Employee | null>(null);
  const [managerTitleType, setManagerTitleType] = useState<"executive" | "other">("executive");
  const [customManagerTitle, setCustomManagerTitle] = useState("");
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "error">("success");
  const [permissionSection, setPermissionSection] = useState<(typeof permissionSections)[number] | null>(null);
  const templates = Array.from(new Set(periods.map((period) => period.name))).filter(Boolean);
  const managerOptions = employees.filter((item) => item.id !== employee.id && item.employee_type === "manager");
  const employeeType = employee.employee_type ?? "employee";

  async function loadData() {
    try {
      const [nextEmployees, nextPeriods] = await Promise.all([
        attendanceService.getEmployees(),
        attendanceService.getPeriods(),
      ]);
      setEmployees(nextEmployees);
      setPeriods(nextPeriods);
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر تحميل الموظفين");
    }
  }

  async function saveEmployee() {
    if (!employee.name?.trim() || !employee.login_code?.trim()) {
      setMessageTone("error");
      setMessage("الاسم ورقم الدخول مطلوبان");
      return;
    }
    if (employeeType === "employee" && !employee.manager_id) {
      setMessageTone("error");
      setMessage("المدير المباشر مطلوب");
      return;
    }
    if (employeeType === "manager" && managerTitleType === "other" && !customManagerTitle.trim()) {
      setMessageTone("error");
      setMessage("اكتب مسمى المدير");
      return;
    }

    try {
      const managerTitle = employeeType === "manager"
        ? managerTitleType === "executive" ? "مدير تنفيذي" : customManagerTitle.trim()
        : null;
      const allowedSections = employeeType === "manager" && managerTitle === "مدير تنفيذي"
        ? allSections
        : Array.from(new Set(employee.allowed_sections?.length ? employee.allowed_sections : ["data"]));

      await attendanceService.saveEmployee({
        ...employee,
        name: employee.name.trim(),
        login_code: employee.login_code.trim(),
        employee_type: employeeType,
        manager_id: employeeType === "manager" ? null : employee.manager_id,
        manager_title: managerTitle,
        monthly_salary: employee.monthly_salary ? Number(employee.monthly_salary) : null,
        allowed_sections: allowedSections,
      });
      setEmployee(emptyEmployee);
      setCustomManagerTitle("");
      setMessageTone("success");
      setMessage("تم حفظ الموظف");
      await loadData();
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر حفظ الموظف");
    }
  }

  async function deleteEmployee(id: string) {
    try {
      await attendanceService.deleteEmployee(id);
      setMessageTone("success");
      setMessage("تم حذف الموظف");
      await loadData();
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر حذف الموظف");
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  return (
    <DashboardLayout>
      <div className="grid gap-5">
        <Card className="grid gap-4">
          <CardTitle>إدارة الموظفين</CardTitle>
          {message ? <Alert tone={messageTone}>{message}</Alert> : null}

          <div className="grid gap-3 md:grid-cols-3">
            <Field label="الاسم">
              <Input value={employee.name ?? ""} onChange={(event) => setEmployee({ ...employee, name: event.target.value })} />
            </Field>
            <Field label="رقم دخول الحساب">
              <Input value={employee.login_code ?? ""} onChange={(event) => setEmployee({ ...employee, login_code: event.target.value })} />
            </Field>
            <Field label="الدوام">
              <Select value={employee.work_template_name ?? ""} onChange={(event) => setEmployee({ ...employee, work_template_name: event.target.value })}>
                <option value="">بدون قالب</option>
                {templates.map((template) => <option key={template} value={template}>{template}</option>)}
              </Select>
            </Field>
            <Field label="النوع">
              <Select
                value={employeeType}
                onChange={(event) => {
                  const nextType = event.target.value as "employee" | "manager";
                  setEmployee({
                    ...employee,
                    employee_type: nextType,
                    job_title: nextType === "manager" ? null : employee.job_title,
                    manager_id: nextType === "manager" ? null : employee.manager_id,
                    manager_title: nextType === "manager" ? employee.manager_title ?? "مدير تنفيذي" : null,
                  });
                  if (nextType === "employee") {
                    setCustomManagerTitle("");
                    setManagerTitleType("executive");
                  }
                }}
              >
                <option value="employee">موظف</option>
                <option value="manager">مدير</option>
              </Select>
            </Field>
            {employeeType === "manager" ? (
              <>
                <Field label="تصنيف المدير">
                  <Select
                    value={managerTitleType}
                    onChange={(event) => {
                      const value = event.target.value as "executive" | "other";
                      setManagerTitleType(value);
                      setEmployee({ ...employee, manager_title: value === "executive" ? "مدير تنفيذي" : customManagerTitle });
                    }}
                  >
                    <option value="executive">مدير تنفيذي</option>
                    <option value="other">أخرى</option>
                  </Select>
                </Field>
                {managerTitleType === "other" ? (
                  <Field label="مسمى المدير">
                    <Input value={customManagerTitle || employee.manager_title || ""} onChange={(event) => { setCustomManagerTitle(event.target.value); setEmployee({ ...employee, manager_title: event.target.value }); }} />
                  </Field>
                ) : null}
              </>
            ) : (
              <Field label="المدير المباشر">
                <Select value={employee.manager_id ?? ""} onChange={(event) => setEmployee({ ...employee, manager_id: event.target.value || null })}>
                  <option value="" disabled>اختر المدير</option>
                  {managerOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </Select>
              </Field>
            )}
            {employeeType === "employee" ? (
              <Field label="المسمى الوظيفي">
                <Input value={employee.job_title ?? ""} onChange={(event) => setEmployee({ ...employee, job_title: event.target.value })} />
              </Field>
            ) : null}
            <Field label="رقم الجوال">
              <Input value={employee.mobile ?? ""} onChange={(event) => setEmployee({ ...employee, mobile: event.target.value })} />
            </Field>
            <Field label="رقم الهوية">
              <Input value={employee.national_id ?? ""} onChange={(event) => setEmployee({ ...employee, national_id: event.target.value })} />
            </Field>
            <Field label="البريد">
              <Input type="email" value={employee.email ?? ""} onChange={(event) => setEmployee({ ...employee, email: event.target.value })} />
            </Field>
            <Field label="تاريخ الميلاد">
              <Input type="date" value={employee.birth_date ?? ""} onChange={(event) => setEmployee({ ...employee, birth_date: event.target.value })} />
            </Field>
            <Field label="الجنس">
              <Select value={employee.gender ?? ""} onChange={(event) => setEmployee({ ...employee, gender: event.target.value })}>
                <option value="">غير محدد</option>
                {genders.map((item) => <option key={item} value={item}>{item}</option>)}
              </Select>
            </Field>
            <Field label="الحالة الاجتماعية">
              <Select value={employee.marital_status ?? ""} onChange={(event) => setEmployee({ ...employee, marital_status: event.target.value })}>
                <option value="">غير محدد</option>
                {maritalStatuses.map((item) => <option key={item} value={item}>{item}</option>)}
              </Select>
            </Field>
            <Field label="الراتب الشهري">
              <Input type="number" value={employee.monthly_salary ?? ""} onChange={(event) => setEmployee({ ...employee, monthly_salary: Number(event.target.value) })} />
            </Field>
          </div>

          <div className="grid gap-2">
            <span className="text-sm font-semibold text-zinc-700">الصلاحيات</span>
            <div className="flex flex-wrap gap-2">
              {permissionSections.map((section) => (
                <Button key={section.value} type="button" variant="secondary" onClick={() => setPermissionSection(section)}>
                  {section.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => { setEmployee(emptyEmployee); setCustomManagerTitle(""); setManagerTitleType("executive"); }}>إلغاء</Button>
            <Button onClick={saveEmployee}>حفظ</Button>
          </div>
        </Card>

        <Card className="grid gap-3">
          <CardTitle>الموظفون</CardTitle>
          {employees.map((item) => (
            <div key={item.id} className="flex flex-col gap-3 rounded-xl border border-zinc-100 bg-zinc-50 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm">
                <strong className="text-zinc-950">{item.name}</strong>
                <span className="mx-2 text-zinc-400">|</span>
                <span>{item.login_code}</span>
                {item.work_template_name ? <span className="text-zinc-500"> - {item.work_template_name}</span> : null}
                {item.employee_type === "manager" ? <span className="text-zinc-500"> - {item.manager_title ?? "مدير"}</span> : null}
                {item.manager_id ? <span className="text-zinc-500"> - المدير: {employees.find((manager) => manager.id === item.manager_id)?.name ?? "-"}</span> : null}
              </div>
              <div className="flex gap-3">
                <TextAction onClick={() => setDisciplinaryEmployee(item)}>إجراء</TextAction>
                <TextAction onClick={() => {
                  setEmployee(item);
                  setManagerTitleType(item.manager_title && item.manager_title !== "مدير تنفيذي" ? "other" : "executive");
                  setCustomManagerTitle(item.manager_title && item.manager_title !== "مدير تنفيذي" ? item.manager_title : "");
                }}>تعديل</TextAction>
                <TextAction tone="danger" onClick={() => deleteEmployee(item.id)}>حذف</TextAction>
              </div>
            </div>
          ))}
        </Card>
      </div>
      <PermissionsModal
        section={permissionSection}
        allowedSections={employee.allowed_sections ?? []}
        onClose={() => setPermissionSection(null)}
        onChange={(allowedSections) => setEmployee({ ...employee, allowed_sections: allowedSections })}
      />
      <DisciplinaryActionModal
        employee={disciplinaryEmployee}
        issuedByEmployeeId={currentEmployee?.id}
        onClose={() => setDisciplinaryEmployee(null)}
        onSaved={() => {
          setMessageTone("success");
          setMessage("تم حفظ الإجراء الإداري");
        }}
      />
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

function PermissionsModal({
  section,
  allowedSections,
  onClose,
  onChange,
}: {
  section: (typeof permissionSections)[number] | null;
  allowedSections: string[];
  onClose: () => void;
  onChange: (allowedSections: string[]) => void;
}) {
  if (!section) return null;

  const selectedSection = section;
  const current = new Set(allowedSections);
  const fullSectionEnabled = current.has(selectedSection.value);

  function update(next: Set<string>) {
    onChange(Array.from(next));
  }

  function toggleSection() {
    const next = new Set(current);
    if (fullSectionEnabled) {
      next.delete(selectedSection.value);
    } else {
      next.add(selectedSection.value);
      selectedSection.items.forEach((item) => next.delete(item.href));
    }
    update(next);
  }

  function togglePage(href: string) {
    const next = new Set(current);
    next.delete(selectedSection.value);
    if (next.has(href)) next.delete(href);
    else next.add(href);
    update(next);
  }

  return (
    <Modal open={Boolean(selectedSection)} title={selectedSection.label}>
      <div className="grid gap-4">
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-zinc-100 bg-zinc-50 p-3 text-sm font-semibold text-zinc-800">
          <Checkbox checked={fullSectionEnabled} onChange={toggleSection} />
          تفعيل كامل الفئة
        </label>

        <div className="grid gap-2">
          {selectedSection.items.map((item) => (
            <label key={item.href} className="flex cursor-pointer items-center gap-3 rounded-xl border border-zinc-100 bg-white px-3 py-2 text-sm font-semibold text-zinc-700">
              <Checkbox checked={fullSectionEnabled || current.has(item.href)} onChange={() => togglePage(item.href)} />
              {item.label}
            </label>
          ))}
        </div>

        <div className="flex justify-end">
          <Button type="button" onClick={onClose}>تم</Button>
        </div>
      </div>
    </Modal>
  );
}
