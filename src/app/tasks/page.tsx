import { Suspense } from "react";
import { TasksView } from "@/components/tasks/TasksView";
import { DashboardLayout } from "@/layouts/DashboardLayout";

export default function TasksPage() {
  return (
    <DashboardLayout>
      <Suspense>
        <TasksView mode="manager" />
      </Suspense>
    </DashboardLayout>
  );
}
