import Image from "next/image";
import { CircleCheck, ShieldCheck, UsersRound } from "lucide-react";
import SearchBar from "./SearchBar";

const trustIndicators = ["Verified Doctors", "Secure Payments", "24/7 Support"];

export default function Hero() {
  return (
    <section id="hero" className="relative mx-auto min-h-[318px] scroll-mt-4 px-5 pb-6 pt-4 sm:px-8 lg:px-12">
      {/* Compact healthcare visual for tablet/mobile; kept subtle so the copy stays readable. */}
      <div className="pointer-events-none absolute inset-0 lg:hidden">
        <div className="hero-circle absolute -right-20 -top-16 size-[280px] rounded-full opacity-45 sm:size-[340px]" />
      </div>

      {/* Full artwork for desktop. */}
      <div className="pointer-events-none absolute inset-0 hidden xl:block">
        <div className="hero-circle absolute left-[57%] top-[-10px] size-[330px] rounded-full opacity-90" />

        <svg
          className="absolute left-[58%] top-[70px] h-[70px] w-[240px] text-white/80"
          viewBox="0 0 240 70"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M0 35h60l10-6 9 18 11-38 10 46 9-20h20l8-4 8 12 8-8h87"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <Image
          src="/images/hospital.png"
          alt="CareSync hospital building"
          width={150}
          height={280}
          priority
          className="absolute left-0 top-0 h-[282px] w-auto opacity-95"
        />

        <Image
          src="/images/hero-doctor.png"
          alt="Smiling medical professional in a CareSync clinic"
          width={250}
          height={355}
          priority
          className="fade-bottom absolute left-[68.5%] top-[-50px] h-[355px] w-auto"
        />

        <div className="soft-card animate-float absolute left-[55%] top-[135px] flex items-center gap-3 rounded-xl px-4 py-2.5">
          <span className="flex size-9 items-center justify-center rounded-lg bg-[#dbeafe] text-blue-600">
            <UsersRound size={20} strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="text-[14px] font-extrabold leading-tight text-navy">10,000+</span>
            <span className="text-[11px] font-semibold text-slate-ink/90">Consultations</span>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-ink/90">
              Illustrative
            </span>
          </span>
        </div>

        <div className="soft-card animate-float-delayed absolute right-[4.5%] top-[28px] flex items-center gap-2.5 rounded-xl px-4 py-2.5">
          <ShieldCheck size={26} className="text-emerald-500" aria-hidden="true" />
          <span className="flex flex-col">
            <span className="text-[14px] font-extrabold leading-tight text-navy">98.4%</span>
            <span className="text-[10px] font-semibold text-slate-ink/90">Patient Satisfaction</span>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-ink/90">
              Illustrative
            </span>
          </span>
        </div>

        <div className="absolute right-[3%] top-[148px] -rotate-6 text-right">
          <p className="font-script text-[42px] leading-none text-[#102a7a]">
            Health
            <br />
            Made Simple
          </p>
          <svg className="ml-auto mt-1 h-3 w-[150px]" viewBox="0 0 150 12" fill="none" aria-hidden="true">
            <path d="M2 8C45 2 95 2 148 5" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      <div className="animate-rise relative z-10 mx-auto w-full max-w-[1640px] xl:ml-[104px] xl:max-w-[720px]">
        <p className="inline-flex flex-wrap items-center gap-1.5 rounded-full bg-[#c7f1e4] px-3 py-1.5 text-[11.5px] font-bold text-[#0d6b49]">
          <CircleCheck size={15} className="text-emerald-500" aria-hidden="true" />
          Demo figure: 10,000+ Patients
          <span className="text-[10px] font-semibold uppercase tracking-wide text-[#0d6b49]">
            Illustrative
          </span>
        </p>

        <h1 className="text-balance mt-3 text-[38px] font-extrabold leading-[1.06] tracking-[-0.035em] text-navy sm:text-[48px] lg:text-[54px]">
          Your <span className="text-primary">Health</span>, Our Priority
        </h1>

        <p className="mt-3 max-w-[580px] text-[14px] font-bold leading-[1.5] text-navy-deep sm:text-[16px]">
          Book trusted specialists, consult online, and get AI-powered health guidance — all in one place.
        </p>

        <div className="mt-5 max-w-[680px]">
          <SearchBar />
        </div>

        <ul className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
          {trustIndicators.map((label) => (
            <li key={label} className="flex items-center gap-1.5 text-[12px] font-bold text-[#0d6b49]">
              <CircleCheck size={15} className="text-emerald-500" aria-hidden="true" />
              {label}
            </li>
          ))}
        </ul>
      </div>

      <div className="pointer-events-none relative z-10 mx-auto mt-4 flex h-[136px] max-w-[340px] items-end justify-center overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_50%_20%,#d9edff_0%,#c5e2ff_62%,#b4d7fb_100%)] xl:hidden sm:h-[168px]">
        <Image
          src="/images/hero-doctor.png"
          alt=""
          aria-hidden="true"
          width={250}
          height={355}
          className="h-[170px] w-auto object-contain sm:h-[210px]"
        />
      </div>
    </section>
  );
}
