"use client";

import { useEffect, useMemo, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Card, CardTitle } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Spinner";
import { Table } from "@/components/ui/Table";
import { attendanceService } from "@/services/attendance.service";
import type { AttendanceEntry, EmployeeRequest, OfficialHoliday, WeeklyAttendanceDay, WorkPeriod } from "@/types/attendance";
import { formatHours, getCurrentWeekDates, summarizeDay } from "@/utils/attendance";

type WeeklyAttendanceTableProps = {
  employeeId: string;
};

const statusLabels = {
  present: "حاضر",
  late: "متأخر",
  absent: "غائب",
  leave: "إجازة",
  rest: "-",
  official_holiday: "إجازة رسمية",
};

export function WeeklyAttendanceTable({ employeeId }: WeeklyAttendanceTableProps) {
  const [entries, setEntries] = useState<AttendanceEntry[]>([]);
  const [periods, setPeriods] = useState<WorkPeriod[]>([]);
  const [holidays, setHolidays] = useState<OfficialHoliday[]>([]);
  const [requests, setRequests] = useState<EmployeeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const dates = useMemo(() => getCurrentWeekDates(), []);
  const rows = useMemo(
    () => dates.map((date) => summarizeDay(date, entries, periods, holidays, requests)),
    [dates, entries, periods, holidays, requests],
  );

  useEffect(() => {
    async function loadEntries() {
      setLoading(true);
      if (!employeeId) {
        setLoading(false);
        return;
      }
      try {
        const [nextEntries, nextPeriods, nextHolidays, nextRequests] = await Promise.all([
          attendanceService.getEntriesBetween(employeeId, dates[0], dates.at(-1) as string),
          attendanceService.getPeriodsForEmployee(employeeId),
          attendanceService.getOfficialHolidays(new Date().getFullYear()),
          attendanceService.getEmployeeRequests(employeeId),
        ]);
        setEntries(nextEntries);
        setPeriods(nextPeriods);
        setHolidays(nextHolidays);
        setRequests(nextRequests);
        setLoading(false);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "تعذر تحميل السجل");
        setLoading(false);
      }
    }

    void loadEntries();
  }, [dates, employeeId]);

  return (
    <Card className="grid gap-4">
      <CardTitle>السجل الأسبوعي</CardTitle>
      {!employeeId ? <Alert tone="warning">أدخل معرف الموظف لعرض السجل.</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      {loading ? (
        <div className="grid min-h-32 place-items-center">
          <Spinner />
        </div>
      ) : (
      <Table<WeeklyAttendanceDay>
        data={rows}
        columns={[
          { key: "day", header: "اليوم" },
          { key: "date", header: "التاريخ" },
          { key: "checkIn", header: "الحضور" },
          { key: "checkOut", header: "الانصراف" },
          { key: "sessions", header: "الجلسات" },
          { key: "workMinutes", header: "ساعات العمل", render: (row) => row.workMinutes ? formatHours(row.workMinutes) : "-" },
          { key: "lateMinutes", header: "دقائق التأخير", render: (row) => row.lateMinutes || "-" },
          { key: "status", header: "الحالة", render: (row) => statusLabels[row.status] },
        ]}
      />
      )}
    </Card>
  );
}
