import { AttendanceSettingsCard } from "@/components/attendance/AttendanceSettingsCard";
import { AttendanceLocationCard } from "@/components/settings/AttendanceLocationCard";
import { AttendanceOvertimeCard } from "@/components/settings/AttendanceOvertimeCard";
import { AccordionCard } from "@/components/ui/AccordionCard";
import { DashboardLayout } from "@/layouts/DashboardLayout";

export function AttendanceSettingsView() {
  return (
    <DashboardLayout>
      <div className="grid gap-5">
        <AccordionCard title="إعدادات الحضور والانصراف" defaultOpen>
          <AttendanceSettingsCard />
        </AccordionCard>
        <AccordionCard title="الساعات الإضافية">
          <AttendanceOvertimeCard />
        </AccordionCard>
        <AccordionCard title="موقع التحضير">
          <AttendanceLocationCard />
        </AccordionCard>
      </div>
    </DashboardLayout>
  );
}
