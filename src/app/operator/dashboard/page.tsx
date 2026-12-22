import type { Metadata } from "next";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import OperatorDashboardClient from "@/components/dashboard/OperatorDashboardClient";

export const metadata: Metadata = {
  title: "Operator Dashboard | CareSync",
  description: "Manage schedules, appointments, patient queues, and operator analytics.",
};

export default function OperatorDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["OPERATOR"]}>
      <OperatorDashboardClient />
    </ProtectedRoute>
  );
}
