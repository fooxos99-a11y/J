import { AttendanceBalancesCard } from "@/components/settings/AttendanceBalancesCard";
import { OfficialHolidaysCard } from "@/components/settings/OfficialHolidaysCard";
import { AccordionCard } from "@/components/ui/AccordionCard";
import { DashboardLayout } from "@/layouts/DashboardLayout";

export function BalancesLeavesView() {
  return (
    <DashboardLayout>
      <div className="grid gap-5">
        <AccordionCard title="إدارة الأرصدة">
          <AttendanceBalancesCard />
        </AccordionCard>
        <AccordionCard title="الإجازات الرسمية">
          <OfficialHolidaysCard />
        </AccordionCard>
      </div>
    </DashboardLayout>
  );
}
