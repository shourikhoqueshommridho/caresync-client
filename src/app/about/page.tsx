import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  Eye,
  HeartHandshake,
  Lightbulb,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Target,
  UserCheck,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { routes } from "@/lib/routes";

export const metadata: Metadata = {
  title: "About Us | CareSync",
  description:
    "Learn about CareSync's mission, vision, core values, and telehealth platform connecting patients, healthcare specialists, and administrators.",
};

interface ValueItem {
  title: string;
  description: string;
  icon: LucideIcon;
  iconBg: string;
  iconColor: string;
}

const coreValues: readonly ValueItem[] = [
  {
    title: "Accessibility",
    description:
      "Streamlined specialist discovery, department browsing, and online scheduling make quality care easier to navigate on any device.",
    icon: Search,
    iconBg: "bg-blue-50",
    iconColor: "text-primary",
  },
  {
    title: "Trust",
    description:
      "Operator accounts require administrator approval before accepting bookings, helping patients connect with reviewed specialist profiles.",
    icon: ShieldCheck,
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
  },
  {
    title: "Innovation",
    description:
      "Modern scheduling locks, verified payment workflows, and an AI Health Assistant for general education work together in one platform.",
    icon: Lightbulb,
    iconBg: "bg-amber-50",
    iconColor: "text-amber-600",
  },
  {
    title: "Compassion",
    description:
      "Clear, calm interfaces reduce friction for patients seeking care and help clinicians focus on consultations rather than paperwork.",
    icon: HeartHandshake,
    iconBg: "bg-rose-50",
    iconColor: "text-rose-600",
  },
  {
    title: "Transparency",
    description:
      "Upfront consultation fees, verified payment tracking, and clear appointment statuses keep every step visible to patients and admins.",
    icon: CheckCircle2,
    iconBg: "bg-indigo-50",
    iconColor: "text-indigo-600",
  },
];

interface AudienceBenefit {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  accentClass: string;
  benefits: readonly string[];
}

const audienceBenefits: readonly AudienceBenefit[] = [
  {
    title: "For Patients",
    subtitle: "Simple discovery and confident booking",
    icon: Users,
    accentClass: "bg-blue-50 text-primary",
    benefits: [
      "Search verified specialists by department, location, condition, or consultation fee.",
      "Book open slots with upfront pricing and verified SSLCommerz checkout.",
      "Track upcoming appointments, cancellations, and payment history in one dashboard.",
      "Explore general health education through the AI Health Assistant.",
    ],
  },
  {
    title: "For Doctors & Operators",
    subtitle: "Structured schedules and focused care",
    icon: Stethoscope,
    accentClass: "bg-teal-50 text-teal-700",
    benefits: [
      "Create, update, and safely deactivate consultation slots with collision protection.",
      "Manage the patient queue from confirmed booking to completed consultation.",
      "Monitor verified revenue, monthly appointment volume, and approved review ratings.",
      "Maintain professional profiles and department affiliations after approval.",
    ],
  },
  {
    title: "For Healthcare Administrators",
    subtitle: "Accountable governance at a glance",
    icon: UserCheck,
    accentClass: "bg-indigo-50 text-indigo-700",
    benefits: [
      "Review and approve or reject incoming operator applications with audit clarity.",
      "Manage users, roles, and account statuses with self-lockout protections.",
      "Organize medical departments and keep public directories accurate.",
      "Audit platform transactions and verified paid revenue by currency.",
    ],
  },
];

interface DemoTeamProfile {
  name: string;
  role: string;
  focus: string;
  image: string;
}

const demoTeamProfiles: readonly DemoTeamProfile[] = [
  {
    name: "Sample Clinical Advisor A",
    role: "Medical Workflow Advisor",
    focus: "Patient triage clarity and specialty directory organization.",
    image: "/images/doctor-1.png",
  },
  {
    name: "Sample Clinical Advisor B",
    role: "Telehealth Experience Advisor",
    focus: "Consultation readiness and smooth online appointment flows.",
    image: "/images/doctor-2.png",
  },
  {
    name: "Sample Operations Lead",
    role: "Care Coordination Advisor",
    focus: "Slot scheduling standards and clinic department taxonomy.",
    image: "/images/doctor-3.png",
  },
  {
    name: "Sample Quality Reviewer",
    role: "Digital Health Safety Advisor",
    focus: "Transparent disclaimers and responsible health education.",
    image: "/images/doctor-4.png",
  },
];

interface WhyChooseItem {
  title: string;
  description: string;
  icon: LucideIcon;
}

const whyChooseItems: readonly WhyChooseItem[] = [
  {
    title: "Secure Booking",
    description:
      "Slot-level locking and unique active booking indexes protect against double-booking and conflicting schedules.",
    icon: Lock,
  },
  {
    title: "Specialist Discovery",
    description:
      "Compound filtering by specialty, location, fee range, and availability helps you locate relevant care faster.",
    icon: CalendarCheck,
  },
  {
    title: "Online Consultations",
    description:
      "Built for modern telehealth and in-person visits with clear appointment tracking from booking to completion.",
    icon: Video,
  },
  {
    title: "Transparent Payment",
    description:
      "Server-derived consultation fees and gateway-verified SSLCommerz transactions ensure accurate payment records.",
    icon: CreditCard,
  },
];

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f4f7fe] text-navy">
      <Navbar activeHref="/about" />

      <main className="flex-1 overflow-x-clip">
        {/* 1. Hero Section */}
        <section
          aria-labelledby="about-hero-heading"
          className="hero-gradient relative overflow-hidden border-b border-blue-100/80"
        >
          <div className="mx-auto grid max-w-[1640px] grid-cols-1 items-center gap-10 px-5 py-12 sm:px-8 md:py-16 lg:grid-cols-12 lg:gap-8 lg:px-12 lg:py-20">
            <div className="animate-rise relative z-10 lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/90 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-primary shadow-sm">
                <Sparkles size={14} aria-hidden="true" />
                About CareSync
              </span>

              <h1
                id="about-hero-heading"
                className="text-balance mt-5 text-[38px] font-extrabold leading-[1.06] tracking-[-0.035em] text-navy sm:text-[48px] lg:text-[54px]"
              >
                Connected Care, Built Around Trust and Clarity
              </h1>

              <p className="mt-4 max-w-xl text-base font-medium leading-relaxed text-slate-ink sm:text-lg">
                CareSync is a modern telehealth and specialist appointment booking platform designed
                to help patients find reviewed specialists, schedule consultations smoothly, and
                manage care from one reliable workspace.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href={routes.specialistSearch}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700"
                >
                  Find Specialists
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link
                  href={routes.howItWorks}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#d6e2f5] bg-white px-6 text-sm font-bold text-navy transition-colors hover:bg-[#f4f7fc]"
                >
                  How It Works
                </Link>
              </div>
            </div>

            <div className="relative flex justify-center lg:col-span-6 lg:justify-end">
              <div className="relative w-full max-w-[460px] overflow-hidden rounded-3xl border border-white/80 bg-white/80 p-3 shadow-[0_24px_50px_-28px_rgba(9,30,92,0.35)]">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#eaf2fd]">
                  <Image
                    src="/images/hospital.png"
                    alt="CareSync telehealth and specialist care facility illustration"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 460px"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Who We Are */}
        <section
          aria-labelledby="who-we-are-heading"
          className="mx-auto max-w-[1640px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20"
        >
          <div className="card-surface grid grid-cols-1 items-center gap-8 overflow-hidden rounded-3xl p-6 sm:p-8 lg:grid-cols-12 lg:p-10">
            <div className="lg:col-span-5">
              <div className="relative aspect-[16/11] w-full overflow-hidden rounded-2xl bg-[#eaf2fd]">
                <Image
                  src="/images/clinic-central-medical.jpg"
                  alt="Modern healthcare clinic reception and consultation environment"
                  fill
                  sizes="(max-width: 1024px) 100vw, 520px"
                  className="object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7">
              <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
                Who We Are
              </span>
              <h2
                id="who-we-are-heading"
                className="mt-2 text-2xl font-extrabold tracking-tight text-navy sm:text-3xl"
              >
                Simplifying the Journey from Discovery to Consultation
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-slate-ink">
                Navigating specialist healthcare often means juggling scattered directories, unclear
                fees, and slow phone scheduling. CareSync brings patients, approved doctors and
                operators, and platform administrators together on a single role-based platform.
              </p>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-ink">
                Whether you are searching for a specialist by department and location, booking an
                available consultation slot with verified payment tracking, or managing clinic
                schedules and approvals, CareSync keeps every interaction structured, secure, and
                easy to follow.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] px-4 py-3">
                  <p className="text-sm font-extrabold text-navy">Role-Based Workspaces</p>
                  <p className="mt-0.5 text-xs text-slate-ink">
                    Dedicated dashboards for Patients, Operators, and Admins.
                  </p>
                </div>
                <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] px-4 py-3">
                  <p className="text-sm font-extrabold text-navy">Responsible Guidance</p>
                  <p className="mt-0.5 text-xs text-slate-ink">
                    AI health education includes clear safety screening and disclaimers.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Our Mission & Vision */}
        <section
          aria-labelledby="mission-vision-heading"
          className="mx-auto max-w-[1640px] px-5 pb-14 sm:px-8 lg:px-12 lg:pb-20"
        >
          <div className="mb-8 text-center">
            <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
              Purpose &amp; Direction
            </span>
            <h2
              id="mission-vision-heading"
              className="mt-2 text-2xl font-extrabold tracking-tight text-navy sm:text-3xl"
            >
              Our Mission &amp; Vision
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <article className="card-surface flex flex-col rounded-3xl p-7 sm:p-8">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-blue-50 text-primary">
                <Target size={24} aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-xl font-extrabold text-navy">Our Mission</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-ink">
                To make specialist healthcare discovery, appointment scheduling, and verified
                payment coordination straightforward and reliable—empowering patients to act with
                confidence while giving clinicians organized tools to manage their practice.
              </p>
            </article>

            <article className="card-surface flex flex-col rounded-3xl p-7 sm:p-8">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <Eye size={24} aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-xl font-extrabold text-navy">Our Vision</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-ink">
                To foster an accessible, trustworthy digital healthcare ecosystem where technology
                removes scheduling barriers, strengthens transparency between clinics and patients,
                and supports timely connections with qualified care professionals.
              </p>
            </article>
          </div>
        </section>

        {/* 4. Our Core Values */}
        <section
          aria-labelledby="core-values-heading"
          className="border-y border-blue-100/80 bg-white py-14 lg:py-20"
        >
          <div className="mx-auto max-w-[1640px] px-5 sm:px-8 lg:px-12">
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
                What Guides Us
              </span>
              <h2
                id="core-values-heading"
                className="mt-2 text-2xl font-extrabold tracking-tight text-navy sm:text-3xl"
              >
                Our Core Values
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-ink sm:text-base">
                Every workflow in CareSync—from operator approval to slot booking and payment
                verification—is shaped by five core principles.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {coreValues.map(({ title, description, icon: Icon, iconBg, iconColor }) => (
                <article
                  key={title}
                  className="flex h-full flex-col rounded-2xl border border-[#e3eaf6] bg-[#f8faff] p-5 transition-shadow hover:shadow-md"
                >
                  <span
                    className={`flex size-11 items-center justify-center rounded-xl ${iconBg} ${iconColor}`}
                  >
                    <Icon size={21} aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-extrabold text-navy">{title}</h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-slate-ink">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 5. How CareSync Helps */}
        <section
          aria-labelledby="how-helps-heading"
          className="mx-auto max-w-[1640px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20"
        >
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
              Built for Every Role
            </span>
            <h2
              id="how-helps-heading"
              className="mt-2 text-2xl font-extrabold tracking-tight text-navy sm:text-3xl"
            >
              How CareSync Helps
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {audienceBenefits.map(({ title, subtitle, icon: Icon, accentClass, benefits }) => (
              <article key={title} className="card-surface flex h-full flex-col rounded-3xl p-7">
                <div className="flex items-center gap-3.5">
                  <span
                    className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${accentClass}`}
                  >
                    <Icon size={23} aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-lg font-extrabold text-navy">{title}</h3>
                    <p className="text-xs font-semibold text-slate-ink">{subtitle}</p>
                  </div>
                </div>

                <ul className="mt-6 space-y-3 text-sm leading-relaxed text-slate-ink">
                  {benefits.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-2.5">
                      <CheckCircle2
                        size={17}
                        className="mt-0.5 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        {/* 6. Our Healthcare Team (Explicitly Labeled Demo Profiles) */}
        <section
          aria-labelledby="team-heading"
          className="border-y border-blue-100/80 bg-white py-14 lg:py-20"
        >
          <div className="mx-auto max-w-[1640px] px-5 sm:px-8 lg:px-12">
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
                Advisory Concept
              </span>
              <h2
                id="team-heading"
                className="mt-2 text-2xl font-extrabold tracking-tight text-navy sm:text-3xl"
              >
                Our Healthcare Advisory Team
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-ink">
                Illustrative role profiles representing the perspectives that guide CareSync&apos;s
                platform design. All entries below are clearly marked{" "}
                <strong className="font-bold text-navy">demo profiles</strong> and do not represent
                real licensed physicians, medical credentials, or clinic affiliations.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {demoTeamProfiles.map((member) => (
                <article
                  key={member.name}
                  className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#e3eaf6] bg-[#f8faff]"
                >
                  <div className="relative aspect-[4/3] w-full bg-[#eaf2fd]">
                    <Image
                      src={member.image}
                      alt={`${member.name} — demo advisory profile illustration`}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover object-top"
                    />
                    <span className="absolute left-3 top-3 rounded-full border border-amber-200 bg-amber-50/95 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-800 shadow-sm">
                      Demo Profile
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-base font-extrabold text-navy">{member.name}</h3>
                    <p className="mt-0.5 text-xs font-bold text-primary">{member.role}</p>
                    <p className="mt-2.5 text-[13px] leading-relaxed text-slate-ink">
                      {member.focus}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 7. Why Choose CareSync */}
        <section
          aria-labelledby="why-choose-heading"
          className="mx-auto max-w-[1640px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20"
        >
          <div className="impact-gradient overflow-hidden rounded-3xl p-7 text-white shadow-[0_24px_50px_-28px_rgba(4,36,109,0.55)] sm:p-10 lg:p-12">
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <span className="inline-flex items-center rounded-full border border-white/25 bg-white/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-blue-100">
                Platform Reliability
              </span>
              <h2
                id="why-choose-heading"
                className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl"
              >
                Why Choose CareSync
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-blue-100 sm:text-base">
                Engineered with practical safeguards so patients, doctors, and administrators can
                rely on accurate schedules and verified transactions.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {whyChooseItems.map(({ title, description, icon: Icon }) => (
                <article
                  key={title}
                  className="flex h-full flex-col rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm"
                >
                  <span className="flex size-11 items-center justify-center rounded-xl bg-white/15 text-white">
                    <Icon size={21} aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-extrabold text-white">{title}</h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-blue-100">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 8. CTA Section */}
        <section
          aria-labelledby="about-cta-heading"
          className="mx-auto max-w-[1640px] px-5 pb-16 sm:px-8 lg:px-12 lg:pb-20"
        >
          <div className="card-surface flex flex-col items-center justify-between gap-6 rounded-3xl p-8 text-center sm:p-10 lg:flex-row lg:text-left">
            <div className="max-w-2xl">
              <h2
                id="about-cta-heading"
                className="text-2xl font-extrabold tracking-tight text-navy sm:text-3xl"
              >
                Ready to Experience Better Specialist Care?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-ink sm:text-base">
                Browse reviewed specialists across medical departments or create your free CareSync
                account to start booking consultations.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href={routes.specialistSearch}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700"
              >
                Find Specialists
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href={routes.register}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#cfdcf2] bg-white px-6 text-sm font-bold text-navy transition-colors hover:bg-[#f4f7fc]"
              >
                Create Account
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
