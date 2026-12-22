import Link from "next/link";
import { ArrowLeft, CalendarX2 } from "lucide-react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { routes } from "@/lib/routes";

export default function BookingDoctorNotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f7f9fe] text-navy">
      <Navbar activeHref={routes.specialistSearch} />

      <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-[#edf3ff] text-primary">
          <CalendarX2 size={30} aria-hidden="true" />
        </div>
        <h1 className="mt-5 text-[24px] font-extrabold text-navy sm:text-[28px]">
          Unable to start booking
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-slate-ink/90">
          We couldn&apos;t find the specialist you selected for this appointment. Please choose a doctor from our directory to continue.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={routes.specialistSearch}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-primary px-5 text-[14px] font-bold text-white transition-colors hover:bg-blue-800 focus-visible:outline"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Find Specialists
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
