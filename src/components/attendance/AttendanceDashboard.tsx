"use client";

import { AttendanceActionCard } from "@/components/attendance/AttendanceActionCard";
import { WeeklyAttendanceTable } from "@/components/attendance/WeeklyAttendanceTable";
import { Alert } from "@/components/ui/Alert";
import { Card } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Spinner";
import { useCurrentEmployeeState } from "@/hooks/useCurrentEmployee";

export function AttendanceDashboard() {
  const { employee, loading } = useCurrentEmployeeState();
  const employeeId = employee?.id ?? "";

  if (loading) {
    return (
      <Card className="grid min-h-52 place-items-center">
        <Spinner />
      </Card>
    );
  }

  return (
    <div className="grid gap-5">
      {!employeeId ? <Alert tone="warning">اضغط أيقونة الحساب وسجل رقم دخول الموظف.</Alert> : null}

      <AttendanceActionCard employeeId={employeeId} />
      <WeeklyAttendanceTable employeeId={employeeId} />
    </div>
  );
}
