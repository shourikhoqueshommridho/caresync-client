import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  Bot,
  CalendarCheck,
  CheckCircle2,
  CirclePlay,
  HeartPulse,
  MessageSquareHeart,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { routes } from "@/lib/routes";

export const metadata: Metadata = {
  title: "How It Works | CareSync",
  description:
    "Learn how CareSync helps you discover specialists, explore clinics and departments, get general AI health guidance, and stay on top of your health in four simple steps.",
};

interface ProcessStep {
  number: string;
  title: string;
  description: string;
  detail: string;
  icon: LucideIcon;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}

const processSteps: readonly ProcessStep[] = [
  {
    number: "01",
    title: "Find Your Need",
    description: "Search for a specialist, department, or clinic.",
    detail:
      "Browse CareSync's directory by medical specialty, condition, or department to find the right care option quickly.",
    icon: Search,
    primaryLabel: "Find Specialists",
    primaryHref: routes.specialistSearch,
    secondaryLabel: "Departments",
    secondaryHref: routes.departments,
  },
  {
    number: "02",
    title: "Book an Appointment",
    description: "Choose a convenient appointment time.",
    detail:
      "Review available specialist profiles and prepare your CareSync account so you are ready to coordinate care with a clinic.",
    icon: CalendarCheck,
    primaryLabel: "Explore Profiles",
    primaryHref: routes.specialistSearch,
    secondaryLabel: "Create Account",
    secondaryHref: routes.register,
  },
  {
    number: "03",
    title: "Get Expert Care",
    description: "Consult qualified healthcare professionals.",
    detail:
      "Connect with experienced doctors across key specialties who can evaluate your symptoms and guide next steps.",
    icon: Stethoscope,
    primaryLabel: "View Specialists",
    primaryHref: routes.specialistSearch,
  },
  {
    number: "04",
    title: "Stay Healthy",
    description: "Follow medical advice and maintain a healthy lifestyle.",
    detail:
      "Use CareSync's AI Health Assistant for general wellness education and everyday health questions between visits.",
    icon: HeartPulse,
    primaryLabel: "AI Health Assistant",
    primaryHref: routes.hero,
  },
];

const priorityHighlights: readonly string[] = [
  "Clear specialist and department discovery in one place",
  "Helpful general health guidance whenever you need context",
  "Designed for smooth access across desktop, tablet, and mobile",
];

export default function HowItWorksPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f4f7fe] text-navy">
      <Navbar activeHref={routes.howItWorks} />

      <main className="flex-1 overflow-x-clip">
        {/* Hero Section */}
        <section
          aria-labelledby="how-it-works-hero-heading"
          className="hero-gradient relative overflow-hidden border-b border-blue-100/80"
        >
          <div className="mx-auto grid max-w-[1640px] grid-cols-1 items-center gap-10 px-5 py-12 sm:px-8 md:py-16 lg:grid-cols-12 lg:gap-8 lg:px-12 lg:py-20">
            <div className="animate-rise relative z-10 lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/90 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-primary shadow-sm">
                <CirclePlay size={15} aria-hidden="true" />
                Simple 4-Step Guide
              </span>

              <h1
                id="how-it-works-hero-heading"
                className="text-balance mt-5 text-[38px] font-extrabold leading-[1.06] tracking-[-0.035em] text-navy sm:text-[48px] lg:text-[54px]"
              >
                How It Works
              </h1>

              <p className="mt-4 max-w-xl text-base font-medium leading-relaxed text-slate-ink sm:text-lg">
                Getting the right care shouldn&apos;t feel complicated. CareSync connects you with
                specialists, clinics, and helpful health guidance in four straightforward steps.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <Link
                  href="#four-step-process"
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-white shadow-[0_10px_24px_-8px_rgba(10,92,245,0.65)] transition hover:bg-[#084cd0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  See the Steps
                  <ArrowDown size={16} aria-hidden="true" />
                </Link>
                <Link
                  href={routes.specialistSearch}
                  className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-6 py-3 text-sm font-bold text-navy shadow-sm transition hover:border-primary/40 hover:bg-blue-50/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Find Specialists
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-semibold text-slate-ink">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck size={18} className="text-primary" aria-hidden="true" />
                  Patient-first experience
                </span>
                <span className="inline-flex items-center gap-2">
                  <Stethoscope size={18} className="text-primary" aria-hidden="true" />
                  Curated departments
                </span>
                <span className="inline-flex items-center gap-2">
                  <HeartPulse size={18} className="text-primary" aria-hidden="true" />
                  Everyday wellness support
                </span>
              </div>
            </div>

            <div className="relative flex justify-center lg:col-span-6 lg:justify-end">
              <div className="relative flex w-full max-w-[480px] items-end justify-center pt-6">
                <div
                  className="hero-circle pointer-events-none absolute bottom-0 size-[280px] rounded-full sm:size-[360px]"
                  aria-hidden="true"
                />

                {/* Decorative floating medical badges */}
                <div className="soft-card animate-float absolute left-2 top-8 z-20 hidden items-center gap-2.5 rounded-2xl px-3.5 py-2.5 sm:flex">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-[#e7efff] text-primary">
                    <CalendarCheck size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-extrabold text-navy">Easy Planning</p>
                    <p className="text-[11px] font-semibold text-slate-ink/80">4 guided steps</p>
                  </div>
                </div>

                <div className="soft-card animate-float-delayed absolute right-0 top-1/2 z-20 hidden -translate-y-1/2 items-center gap-2.5 rounded-2xl px-3.5 py-2.5 sm:flex">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-[#e7efff] text-primary">
                    <ShieldCheck size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-extrabold text-navy">Trusted Care</p>
                    <p className="text-[11px] font-semibold text-slate-ink/80">Verified directories</p>
                  </div>
                </div>

                <div className="relative z-10 w-[290px] sm:w-[360px] lg:w-[390px]">
                  <Image
                    src="/images/hero-doctor.png"
                    alt="Smiling CareSync doctor illustration ready to help patients navigate care"
                    width={560}
                    height={620}
                    priority
                    className="fade-bottom h-auto w-full object-contain drop-shadow-[0_18px_36px_rgba(9,30,92,0.16)]"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Four-Step Process Section */}
        <section
          id="four-step-process"
          aria-labelledby="four-step-heading"
          className="mx-auto max-w-[1640px] scroll-mt-6 px-5 py-14 sm:px-8 lg:px-12 lg:py-20"
        >
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e7efff] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-primary">
              Your Care Journey
            </span>
            <h2
              id="four-step-heading"
              className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl"
            >
              Get Quality Healthcare in 4 Simple Steps
            </h2>
            <p className="mt-3 text-sm font-medium leading-relaxed text-slate-ink sm:text-base">
              Follow a clear path from discovering the right specialist to maintaining healthy
              habits every day.
            </p>
          </div>

          <ol className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4 xl:gap-4">
            {processSteps.map((step, index) => {
              const Icon = step.icon;
              const isLast = index === processSteps.length - 1;

              return (
                <li key={step.number} className="relative flex flex-col">
                  <article className="card-surface group flex h-full flex-col rounded-3xl p-6 transition duration-200 hover:-translate-y-1 hover:border-blue-300/90 hover:shadow-[0_18px_34px_-18px_rgba(10,92,245,0.35)]">
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-[#e7efff] text-primary transition group-hover:bg-primary group-hover:text-white">
                        <Icon size={24} strokeWidth={2} aria-hidden="true" />
                      </span>
                      <span className="rounded-full bg-[#eef4ff] px-3 py-1 text-xs font-extrabold tracking-wider text-primary">
                        STEP {step.number}
                      </span>
                    </div>

                    <h3 className="mt-5 text-xl font-extrabold tracking-tight text-navy">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm font-bold text-slate-ink">{step.description}</p>
                    <p className="mt-2 flex-1 text-sm font-medium leading-relaxed text-slate-ink/85">
                      {step.detail}
                    </p>

                    <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-blue-100/90 pt-4">
                      <Link
                        href={step.primaryHref}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#e7efff] px-4 py-2 text-xs font-bold text-primary transition hover:bg-primary hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        {step.primaryLabel}
                        <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                      {step.secondaryLabel && step.secondaryHref && (
                        <Link
                          href={step.secondaryHref}
                          className="inline-flex items-center rounded-full border border-blue-100 bg-white px-3.5 py-2 text-xs font-bold text-slate-ink transition hover:border-primary/40 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          {step.secondaryLabel}
                        </Link>
                      )}
                    </div>
                  </article>

                  {!isLast && (
                    <>
                      <span
                        aria-hidden="true"
                        className="mx-auto my-2 flex size-8 items-center justify-center rounded-full border border-blue-200 bg-white text-primary shadow-sm md:hidden"
                      >
                        <ArrowDown size={16} />
                      </span>
                      <span
                        aria-hidden="true"
                        className={`absolute -right-[24px] top-1/2 z-10 hidden size-7 -translate-y-1/2 items-center justify-center rounded-full border border-blue-200 bg-white text-primary shadow-sm xl:-right-[22px] xl:flex ${index % 2 === 0 ? "md:flex" : ""}`}
                      >
                        <ArrowRight size={14} />
                      </span>
                    </>
                  )}
                </li>
              );
            })}
          </ol>

          <p className="mt-6 text-center text-xs font-semibold text-slate-ink/80">
            Note: Direct online appointment booking is not connected to a live scheduling backend
            yet—use Find Specialists to explore options and prepare your account.
          </p>
        </section>

        {/* AI Health Assistant Promotional Section */}
        <section
          aria-labelledby="ai-promo-heading"
          className="mx-auto max-w-[1640px] px-5 pb-14 sm:px-8 lg:px-12 lg:pb-20"
        >
          <div className="impact-gradient relative overflow-hidden rounded-3xl px-6 py-10 text-white shadow-[0_24px_48px_-24px_rgba(0,9,88,0.55)] sm:px-10 sm:py-12 lg:flex lg:items-center lg:justify-between lg:gap-10 lg:px-14">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-white/10 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 left-1/4 size-72 rounded-full bg-blue-400/20 blur-3xl"
            />

            <div className="relative z-10 flex flex-col items-start gap-6 sm:flex-row sm:items-center lg:max-w-3xl">
              <div className="relative flex size-24 shrink-0 items-center justify-center rounded-3xl border border-white/25 bg-white/15 shadow-inner backdrop-blur-sm sm:size-28">
                <Bot size={48} className="text-white" strokeWidth={1.75} aria-hidden="true" />
                <span className="absolute -right-2 -top-2 flex size-9 items-center justify-center rounded-full bg-white text-primary shadow-md">
                  <Sparkles size={18} aria-hidden="true" />
                </span>
              </div>

              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-blue-100">
                  <MessageSquareHeart size={14} aria-hidden="true" />
                  CareSync AI Companion
                </span>
                <h2
                  id="ai-promo-heading"
                  className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl"
                >
                  Need quick health advice?
                </h2>
                <p className="mt-2 max-w-xl text-sm font-medium leading-relaxed text-blue-100 sm:text-base">
                  Ask our AI Health Assistant about common symptoms, wellness tips, or which
                  medical department to explore. Designed for general education—always consult a
                  qualified clinician for diagnosis or treatment.
                </p>
              </div>
            </div>

            <div className="relative z-10 mt-7 flex shrink-0 flex-wrap items-center gap-3 lg:mt-0">
              <Link
                href={routes.hero}
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-extrabold text-primary shadow-lg transition hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Try AI Health Assistant
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* Your Health, Our Priority Section */}
        <section
          aria-labelledby="priority-heading"
          className="mx-auto max-w-[1640px] px-5 pb-16 sm:px-8 lg:px-12 lg:pb-24"
        >
          <div className="card-surface rounded-3xl px-6 py-10 sm:px-10 sm:py-12 lg:grid lg:grid-cols-12 lg:items-center lg:gap-10">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e7efff] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-primary">
                <HeartPulse size={14} aria-hidden="true" />
                CareSync Commitment
              </span>
              <h2
                id="priority-heading"
                className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl"
              >
                Your Health, Our Priority
              </h2>
              <p className="mt-3 max-w-2xl text-sm font-medium leading-relaxed text-slate-ink sm:text-base">
                CareSync brings together specialist discovery, department guides, and practical
                health tools so you can navigate every stage of care with clarity and confidence.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <Link
                  href={routes.home}
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-white shadow-[0_10px_24px_-8px_rgba(10,92,245,0.65)] transition hover:bg-[#084cd0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Start Exploring
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link
                  href={routes.departments}
                  className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-6 py-3 text-sm font-bold text-navy shadow-sm transition hover:border-primary/40 hover:bg-blue-50/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Browse Departments
                </Link>
              </div>
            </div>

            <div className="mt-8 lg:col-span-5 lg:mt-0">
              <ul className="space-y-3 rounded-2xl border border-blue-100 bg-[#f7faff] p-5 sm:p-6">
                {priorityHighlights.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <CheckCircle2
                      size={20}
                      className="mt-0.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span className="text-sm font-semibold leading-snug text-navy">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
