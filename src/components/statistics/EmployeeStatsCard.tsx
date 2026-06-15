import { StatRing } from "@/components/statistics/StatRing";
import type { EmployeeStatistics } from "@/utils/statistics";

type EmployeeStatsCardProps = {
  stats: EmployeeStatistics;
};

export function EmployeeStatsCard({ stats }: EmployeeStatsCardProps) {
  return (
    <section className="grid gap-5 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm shadow-zinc-950/5 sm:p-5">
      <div className="grid gap-1 text-right">
        <h3 className="text-lg font-black text-zinc-950">{stats.employee.name}</h3>
        {stats.employee.job_title ? <span className="text-sm font-semibold text-zinc-500">{stats.employee.job_title}</span> : null}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatRing label="الحضور" value={stats.attendance} />
        <StatRing label="الانضباط" value={stats.discipline} />
        <StatRing label="المهام" value={stats.tasks} />
        <StatRing label="الطلبات" value={stats.requests} />
        <StatRing label="المعاملات" value={stats.transactions} />
      </div>
    </section>
  );
}
