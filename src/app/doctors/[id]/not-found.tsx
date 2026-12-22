import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { routes } from "@/lib/routes";

export default function DoctorNotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f7f9fe] text-navy">
      <Navbar activeHref={routes.specialistSearch} />

      <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-[#edf3ff] text-primary">
          <SearchX size={30} aria-hidden="true" />
        </div>
        <h1 className="mt-5 text-[24px] font-extrabold text-navy sm:text-[28px]">
          Specialist not found
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-slate-ink/90">
          We couldn&apos;t find a doctor profile matching that link. The specialist may have been removed or the URL may be incorrect.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={routes.specialistSearch}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-primary px-5 text-[14px] font-bold text-white transition-colors hover:bg-blue-800 focus-visible:outline"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Browse All Specialists
          </Link>
          <Link
            href={routes.home}
            className="inline-flex min-h-[42px] items-center rounded-xl border border-[#d6e4ff] bg-white px-5 text-[14px] font-bold text-navy transition-colors hover:bg-[#f2f6fc] focus-visible:outline"
          >
            Go Home
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
