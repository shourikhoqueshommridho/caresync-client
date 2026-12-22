import type { Metadata } from "next";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import PatientDashboardClient from "@/components/dashboard/PatientDashboardClient";

export const metadata: Metadata = {
  title: "Patient Dashboard | CareSync",
  description: "Manage your CareSync appointments, medical records, and account.",
};

export default function PatientDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["PATIENT"]}>
      <PatientDashboardClient />
    </ProtectedRoute>
  );
}
