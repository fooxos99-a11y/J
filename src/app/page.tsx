import { AttendanceDashboard } from "@/components/attendance/AttendanceDashboard";
import { DashboardLayout } from "@/layouts/DashboardLayout";

export default function Home() {
  return (
    <DashboardLayout>
      <AttendanceDashboard />
    </DashboardLayout>
  );
}
