import type { Metadata } from "next";
import { Suspense } from "react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { routes } from "@/lib/routes";
import BookingClient from "./BookingClient";

type BookAppointmentPageProps = {
  params: Promise<{ doctorId: string }>;
};

export const metadata: Metadata = {
  title: "Book Appointment | CareSync",
  description:
    "Select an available specialist consultation slot and reserve your appointment on CareSync.",
};

function BookingPageFallback() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading booking options"
      className="mx-auto w-full max-w-[1140px] flex-1 px-4 py-5 sm:px-6 sm:py-7"
    >
      <div className="mb-4 h-4 w-56 animate-pulse rounded bg-[#e3eaf6]" />
      <div className="mb-2 h-8 w-52 animate-pulse rounded bg-[#e3eaf6]" />
      <div className="mb-5 h-4 w-80 max-w-full animate-pulse rounded bg-[#eef2fa]" />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="space-y-5">
          <div className="h-36 animate-pulse rounded-2xl border border-[#e3eaf6] bg-white" />
          <div className="h-52 animate-pulse rounded-2xl border border-[#e3eaf6] bg-white" />
          <div className="h-64 animate-pulse rounded-2xl border border-[#e3eaf6] bg-white" />
        </div>
        <div className="h-80 animate-pulse rounded-2xl border border-[#dce6f7] bg-white" />
      </div>
    </main>
  );
}

async function BookingContent({ params }: BookAppointmentPageProps) {
  const { doctorId } = await params;

  return (
    <ProtectedRoute allowedRoles={["PATIENT"]}>
      <BookingClient doctorId={doctorId} />
    </ProtectedRoute>
  );
}

export default function BookAppointmentPage({
  params,
}: BookAppointmentPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f7f9fe] text-navy">
      <Navbar activeHref={routes.specialistSearch} />
      <Suspense fallback={<BookingPageFallback />}>
        <BookingContent params={params} />
      </Suspense>
      <Footer />
    </div>
  );
}
