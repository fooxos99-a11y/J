import { Suspense } from "react";
import { TasksView } from "@/components/tasks/TasksView";
import { DashboardLayout } from "@/layouts/DashboardLayout";

export default function MyTasksPage() {
  return (
    <DashboardLayout>
      <Suspense>
        <TasksView mode="employee" />
      </Suspense>
    </DashboardLayout>
  );
}
