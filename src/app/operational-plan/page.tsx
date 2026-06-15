import { EmployeeOperationalPlanView } from "@/components/operational-plans/EmployeeOperationalPlanView";
import { DashboardLayout } from "@/layouts/DashboardLayout";

export default function OperationalPlanPage() {
  return (
    <DashboardLayout>
      <EmployeeOperationalPlanView />
    </DashboardLayout>
  );
}
