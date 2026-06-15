import type { ReactNode } from "react";
import { DashboardLayout } from "@/layouts/DashboardLayout";

type BlankDashboardPageProps = {
  children?: ReactNode;
};

export function BlankDashboardPage({ children = null }: BlankDashboardPageProps) {
  return <DashboardLayout>{children}</DashboardLayout>;
}
