import type { Metadata } from "next";
import ClinicsDepartmentsClient from "./ClinicsDepartmentsClient";

export const metadata: Metadata = {
  title: "Clinics & Departments | CareSync",
  description:
    "Browse medical departments and illustrative outpatient clinics across CareSync. Search by specialty, care area, or clinic location.",
};

export default function ClinicsDepartmentsPage() {
  return <ClinicsDepartmentsClient />;
}
