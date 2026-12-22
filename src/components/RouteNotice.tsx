import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { routes } from "@/lib/routes";
import { LogoMark } from "./Icons";

type RouteNoticeProps = {
  title: string;
  message: string;
  eyebrow?: string;
};

export default function RouteNotice({ title, message, eyebrow = "CareSync demo" }: RouteNoticeProps) {
  return (
    <main className="hero-gradient min-h-screen px-5 py-8 text-navy sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[1040px]">
        <Link href={routes.home} className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl focus-visible:outline">
          <LogoMark size={42} />
          <span className="flex flex-col">
            <span className="text-[21px] font-extrabold leading-none tracking-tight">
              Care<span className="text-primary">Sync</span>
            </span>
            <span className="mt-1 text-[10px] font-semibold text-slate-ink/90">Better Care. Brighter Life.</span>
          </span>
        </Link>

        <section
          aria-labelledby="route-notice-heading"
          className="card-surface mt-12 max-w-[680px] rounded-3xl p-6 sm:p-10"
        >
          <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-primary">{eyebrow}</p>
          <h1 id="route-notice-heading" className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
            {title}
          </h1>
          <p className="mt-4 text-base font-medium leading-relaxed text-slate-ink">{message}</p>
          <Link
            href={routes.home}
            className="mt-7 inline-flex cursor-pointer items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-blue-800"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Return to homepage
          </Link>
        </section>
      </div>
    </main>
  );
}
