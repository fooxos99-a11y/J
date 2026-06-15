"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { EmployeeStatsCard } from "@/components/statistics/EmployeeStatsCard";
import { Alert } from "@/components/ui/Alert";
import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { attendanceService } from "@/services/attendance.service";
import { tasksService } from "@/services/tasks.service";
import { transactionsService } from "@/services/transactions.service";
import type { AttendanceEntry, Employee, EmployeeRequest, EmployeeTransaction, WorkPeriod } from "@/types/attendance";
import type { EmployeeTask } from "@/types/tasks";
import { buildEmployeeStatistics, getStatisticsDateRange, type StatisticsPeriod } from "@/utils/statistics";

const periodOptions: Array<{ label: string; value: StatisticsPeriod }> = [
  { label: "اليوم", value: "today" },
  { label: "آخر أسبوع", value: "week" },
  { label: "آخر شهر", value: "month" },
  { label: "آخر سنة", value: "year" },
];

export function StatisticsView() {
  const [period, setPeriod] = useState<StatisticsPeriod>("today");
  const [employeeFilter, setEmployeeFilter] = useState("all");
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [entries, setEntries] = useState<AttendanceEntry[]>([]);
  const [tasks, setTasks] = useState<EmployeeTask[]>([]);
  const [requests, setRequests] = useState<EmployeeRequest[]>([]);
  const [transactions, setTransactions] = useState<EmployeeTransaction[]>([]);
  const [periods, setPeriods] = useState<WorkPeriod[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const { startDate, endDate } = useMemo(() => getStatisticsDateRange(period), [period]);

  const loadStatistics = useCallback(async () => {
    setLoading(true);
    setMessage("");

    try {
      const nextEmployees = await attendanceService.getEmployees();
      const employeeIds = nextEmployees.map((employee) => employee.id);
      const [nextEntries, nextTasks, nextRequests, nextTransactions, nextPeriods] = await Promise.all([
        attendanceService.getEntriesForEmployees(employeeIds),
        tasksService.getTasks(),
        attendanceService.getAllEmployeeRequests(),
        transactionsService.getAllTransactions(),
        attendanceService.getPeriods(),
      ]);

      setEmployees(nextEmployees);
      setEntries(nextEntries);
      setTasks(nextTasks);
      setRequests(nextRequests);
      setTransactions(nextTransactions);
      setPeriods(nextPeriods);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر تحميل المؤشرات");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadStatistics();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadStatistics]);

  const statistics = useMemo(() => {
    const selectedEmployees = employeeFilter === "all" ? employees : employees.filter((employee) => employee.id === employeeFilter);
    return buildEmployeeStatistics({
      employees: selectedEmployees,
      entries,
      tasks,
      requests,
      transactions,
      periods,
      startDate,
      endDate,
    });
  }, [employeeFilter, employees, endDate, entries, periods, requests, startDate, tasks, transactions]);

  return (
    <DashboardLayout>
      <div className="grid gap-5">
        <Card className="grid gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-start">
            <label className="grid w-full gap-1 text-sm font-semibold text-zinc-700 sm:w-48">
              الفترة
              <Select value={period} onChange={(event) => setPeriod(event.target.value as StatisticsPeriod)}>
                {periodOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </Select>
            </label>
            <label className="grid w-full gap-1 text-sm font-semibold text-zinc-700 sm:w-64">
              الموظف
              <Select value={employeeFilter} onChange={(event) => setEmployeeFilter(event.target.value)}>
                <option value="all">جميع الموظفين</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>{employee.name}</option>
                ))}
              </Select>
            </label>
          </div>
        </Card>

        {message ? <Alert tone="error">{message}</Alert> : null}

        {loading ? (
          <Card className="grid min-h-52 place-items-center">
            <Spinner />
          </Card>
        ) : (
          <div className="grid gap-4">
            {statistics.map((item) => (
              <EmployeeStatsCard key={item.employee.id} stats={item} />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
