"use client";

import { useEffect, useState } from "react";
import { employeeSessionDataKey, employeeSessionEvent, employeeSessionKey } from "@/constants/session";
import { attendanceService } from "@/services/attendance.service";
import type { Employee } from "@/types/attendance";

export function useCurrentEmployeeState() {
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    function loadEmployee() {
      setLoading(true);
      const employeeId = window.localStorage.getItem(employeeSessionKey);
      if (!employeeId) {
        window.localStorage.removeItem(employeeSessionDataKey);
        setEmployee(null);
        setLoading(false);
        return;
      }
      const cached = window.localStorage.getItem(employeeSessionDataKey);
      if (cached) {
        try {
          setEmployee(JSON.parse(cached) as Employee);
          setLoading(false);
        } catch {
          window.localStorage.removeItem(employeeSessionDataKey);
        }
      }

      attendanceService.getEmployees()
        .then((employees) => {
          const nextEmployee = employees.find((item) => item.id === employeeId) ?? null;
          setEmployee(nextEmployee);
          if (nextEmployee) window.localStorage.setItem(employeeSessionDataKey, JSON.stringify(nextEmployee));
        })
        .catch(() => {
          window.localStorage.removeItem(employeeSessionDataKey);
          setEmployee(null);
        })
        .finally(() => setLoading(false));
    }

    const timer = window.setTimeout(loadEmployee, 0);
    window.addEventListener(employeeSessionEvent, loadEmployee);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(employeeSessionEvent, loadEmployee);
    };
  }, []);

  return { employee, loading };
}

export function useCurrentEmployee() {
  return useCurrentEmployeeState().employee;
}

export function useCurrentEmployeeId() {
  return useCurrentEmployee()?.id ?? "";
}
