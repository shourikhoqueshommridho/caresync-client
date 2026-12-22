import type { Metadata } from "next";
import { Suspense } from "react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { routes } from "@/lib/routes";
import DoctorDetailsClient from "./DoctorDetailsClient";

type DoctorDetailsPageProps = {
  params: Promise<{ id: string }>;
};

export const metadata: Metadata = {
  title: "Specialist Profile | CareSync",
  description:
    "View verified specialist details, consultation fee, approved patient reviews, and live appointment availability on CareSync.",
};

function DoctorDetailsFallback() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading specialist details"
      className="mx-auto w-full max-w-[1140px] flex-1 px-4 py-5 sm:px-6 sm:py-7"
    >
      <div className="mb-4 h-4 w-56 animate-pulse rounded bg-[#e3eaf6]" />
      <section className="rounded-2xl border border-[#e3eaf6] bg-white p-4 sm:p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-start">
          <div className="aspect-[4/5] w-full shrink-0 animate-pulse rounded-xl bg-[#eaf1fc] sm:max-w-[260px] md:w-[240px]" />
          <div className="flex-1 space-y-3">
            <div className="h-6 w-28 animate-pulse rounded-full bg-[#edf3ff]" />
            <div className="h-8 w-64 animate-pulse rounded bg-[#e3eaf6]" />
            <div className="h-4 w-40 animate-pulse rounded bg-[#eef2fa]" />
            <div className="h-4 w-52 animate-pulse rounded bg-[#eef2fa]" />
            <div className="mt-4 flex flex-wrap gap-3">
              <div className="h-8 w-32 animate-pulse rounded-lg bg-[#f2f6fc]" />
              <div className="h-8 w-36 animate-pulse rounded-lg bg-[#f2f6fc]" />
            </div>
          </div>
        </div>
      </section>
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_350px] lg:items-start">
        <div className="space-y-5">
          <div className="h-36 animate-pulse rounded-2xl border border-[#e3eaf6] bg-white" />
          <div className="h-28 animate-pulse rounded-2xl border border-[#e3eaf6] bg-white" />
        </div>
        <div className="h-80 animate-pulse rounded-2xl border border-[#dce6f7] bg-white" />
      </div>
    </main>
  );
}

async function DoctorDetailsContent({ params }: DoctorDetailsPageProps) {
  const { id } = await params;
  return <DoctorDetailsClient doctorId={id} />;
}

export default function DoctorDetailsPage({
  params,
}: DoctorDetailsPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f7f9fe] text-navy">
      <Navbar activeHref={routes.specialistSearch} />
      <Suspense fallback={<DoctorDetailsFallback />}>
        <DoctorDetailsContent params={params} />
      </Suspense>
      <Footer />
    </div>
  );
}
