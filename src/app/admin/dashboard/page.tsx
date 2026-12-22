import type { Metadata } from "next";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import AdminDashboardClient from "@/components/dashboard/AdminDashboardClient";

export const metadata: Metadata = {
  title: "Admin Dashboard | CareSync",
  description: "CareSync platform administration, operator approvals, and management.",
};

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["ADMIN"]}>
      <AdminDashboardClient />
    </ProtectedRoute>
  );
}
