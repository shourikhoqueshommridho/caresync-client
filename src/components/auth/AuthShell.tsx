import Image from "next/image";
import Link from "next/link";
import {
  CalendarDays,
  ShieldCheck,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { routes } from "@/lib/routes";
import { LogoMark } from "../Icons";

type AuthMode = "login" | "register";

type AuthShellProps = {
  mode: AuthMode;
  children: ReactNode;
};

const benefits: { title: string; description: string; icon: LucideIcon }[] = [
  {
    title: "Easy Appointment Booking",
    description: "Book your doctor in just a few clicks",
    icon: CalendarDays,
  },
  {
    title: "Expert Medical Care",
    description: "Consult with trusted specialists",
    icon: Stethoscope,
  },
  {
    title: "Secure & Reliable",
    description: "Your health information stays private",
    icon: ShieldCheck,
  },
];

function Brand() {
  return (
    <Link
      href={routes.home}
      aria-label="CareSync home"
      className="inline-flex cursor-pointer items-center gap-3 rounded-xl focus-visible:outline"
    >
      <LogoMark size={54} className="size-11 sm:size-[54px]" />
      <span className="flex flex-col">
        <span className="text-[25px] font-extrabold leading-none tracking-tight text-navy sm:text-[30px]">
          Care<span className="text-primary">Sync</span>
        </span>
        <span className="mt-1 text-[10px] font-semibold tracking-tight text-slate-ink/90 sm:text-[11px]">
          Better Care. Brighter Life.
        </span>
      </span>
    </Link>
  );
}

function BenefitsList({ compact = false }: { compact?: boolean }) {
  return (
    <ul className={`flex flex-col ${compact ? "gap-2.5" : "gap-3.5"}`}>
      {benefits.map(({ title, description, icon: Icon }) => (
        <li key={title} className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-white/75 bg-white/70 text-primary shadow-[0_8px_24px_-16px_rgba(9,30,92,0.4)] sm:size-[54px]">
            <Icon size={compact ? 21 : 25} strokeWidth={2.1} aria-hidden="true" />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="text-[12px] font-extrabold leading-tight text-navy sm:text-[15px]">
              {title}
            </span>
            <span className="mt-1 text-[10px] font-medium leading-snug text-slate-ink sm:text-[12px]">
              {description}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function AuthFormCard({ children }: { children: ReactNode }) {
  return (
    <section className="relative z-10 mx-auto w-full max-w-[620px] rounded-[28px] border border-white/90 bg-white/70 px-5 py-6 shadow-[0_24px_70px_-32px_rgba(9,30,92,0.34)] backdrop-blur-xl sm:rounded-[34px] sm:px-8 sm:py-7 lg:px-10 lg:py-8">
      {children}
    </section>
  );
}

export default function AuthShell({ mode, children }: AuthShellProps) {
  const accountPrompt =
    mode === "login" ? "Don’t have an account?" : "Already have an account?";
  const accountAction = mode === "login" ? "Sign Up" : "Log In";
  const accountHref = mode === "login" ? routes.register : routes.login;

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[#edf4ff] text-navy">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-48 size-[620px] rounded-full bg-[radial-gradient(circle,#d4e4ff_0%,rgba(212,228,255,0)_70%)]" />
        <div className="absolute -right-48 top-[18%] size-[720px] rounded-full bg-[radial-gradient(circle,#c3ddff_0%,rgba(195,221,255,0)_69%)]" />
        <div className="absolute -bottom-80 left-[12%] size-[720px] rounded-full bg-[radial-gradient(circle,#cfe5ff_0%,rgba(207,229,255,0)_68%)]" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1600px] flex-col px-4 py-4 sm:px-8 sm:py-5 lg:px-12">
        <header className="flex items-center justify-between gap-3">
          <Brand />
          <p className="flex items-center gap-2 text-right text-[11px] font-semibold text-navy sm:text-[13px]">
            <span className="hidden sm:inline">{accountPrompt}</span>
            <Link
              href={accountHref}
              className="cursor-pointer rounded-xl border border-[#abc8ff] bg-white/45 px-3.5 py-2 font-bold text-primary transition-colors hover:border-primary hover:bg-white/80 focus-visible:outline sm:px-4"
            >
              {accountAction}
            </Link>
          </p>
        </header>

        <div className="mx-auto grid w-full flex-1 items-center gap-5 py-5 xl:max-w-[1440px] xl:grid-cols-[minmax(0,1.03fr)_minmax(540px,0.97fr)] xl:gap-8 xl:py-2">
          <aside className="relative min-h-[292px] overflow-hidden rounded-[26px] border border-white/55 bg-white/20 px-5 py-6 sm:min-h-[330px] sm:px-7 sm:py-7 xl:min-h-[720px] xl:overflow-visible xl:rounded-none xl:border-0 xl:bg-transparent xl:px-2 xl:py-0">
            <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 size-[310px] rounded-full bg-[radial-gradient(circle,#a9ceff_0%,rgba(169,206,255,0)_70%)] opacity-80 xl:hidden" />

            <div className="relative z-20 max-w-[560px] xl:absolute xl:left-2 xl:top-[8%]">
              <h1 className="text-balance text-[38px] font-extrabold leading-[1.02] tracking-[-0.045em] text-navy sm:text-[48px] xl:text-[58px] 2xl:text-[64px]">
                Your <span className="text-primary">Health,</span>
                <br />
                Our Priority
              </h1>
              <p className="mt-3 text-[16px] font-semibold tracking-tight text-navy sm:text-[19px] xl:text-[21px]">
                Book smarter. Live healthier.
              </p>
            </div>

            <svg
              aria-hidden="true"
              viewBox="0 0 240 70"
              fill="none"
              className="pointer-events-none absolute right-[8%] top-[19%] hidden h-[70px] w-[240px] text-white/90 xl:block"
            >
              <path
                d="M0 35h60l10-6 9 18 11-38 10 46 9-20h20l8-4 8 12 8-8h87"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <div className="relative z-20 mt-5 grid grid-cols-[minmax(0,1fr)_minmax(88px,0.45fr)] items-center gap-2 sm:mt-6 sm:grid-cols-[minmax(0,1fr)_minmax(130px,0.55fr)] xl:absolute xl:left-2 xl:top-[34%] xl:mt-0 xl:block">
              <BenefitsList compact />
              <div className="relative flex h-[170px] items-end justify-center overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_50%_18%,#e4f1ff_0%,#c5e1ff_70%,#b2d6ff_100%)] sm:h-[210px] xl:hidden">
                <Image
                  src="/images/hero-doctor.png"
                  alt="Smiling doctor wearing a white coat and stethoscope"
                  width={250}
                  height={355}
                  priority
                  className="h-[170px] w-auto max-w-none object-contain sm:h-[210px]"
                />
              </div>
            </div>

            <div className="pointer-events-none absolute bottom-[-28px] right-[-10px] z-10 hidden h-[520px] w-[370px] items-end justify-center xl:flex 2xl:right-[2%]">
              <Image
                src="/images/hero-doctor.png"
                alt="Smiling doctor wearing a white coat and stethoscope"
                width={250}
                height={355}
                priority
                className="h-[520px] w-auto max-w-none object-contain"
              />
            </div>

            <p className="pointer-events-none relative z-20 mt-4 rotate-[-5deg] font-script text-[31px] leading-[0.9] text-[#1245b7] sm:ml-3 sm:text-[38px] xl:absolute xl:bottom-[4%] xl:left-5 xl:mt-0 xl:text-[42px]">
              Health
              <br />
              Made Simple
              <svg className="ml-1 mt-2 h-2.5 w-[150px]" viewBox="0 0 150 12" fill="none" aria-hidden="true">
                <path d="M2 8C45 2 95 2 148 5" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
              </svg>
            </p>
          </aside>

          <AuthFormCard>{children}</AuthFormCard>
        </div>
      </div>
    </main>
  );
}
