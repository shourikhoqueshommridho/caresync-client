import { ChartColumn } from "lucide-react";
import { platformStats } from "./data";

export default function Impact() {
  return (
    <section id="impact" aria-labelledby="impact-heading" className="impact-gradient relative overflow-hidden rounded-2xl px-5 py-2.5 text-white">
      <svg
        className="pointer-events-none absolute -right-2 top-1/2 h-[150px] w-[220px] -translate-y-1/2 text-white/10"
        viewBox="0 0 220 150"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M0 75h45l12-10 12 36 14-78 14 78 12-26h18l10-8 10 22 10-14h73"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className="relative flex items-center justify-between gap-3">
        <h2 id="impact-heading" className="flex items-center gap-2 text-[15px] font-extrabold tracking-tight">
          <ChartColumn size={17} strokeWidth={2.4} aria-hidden="true" />
          Our Impact
        </h2>
        <span className="text-[10px] font-semibold uppercase tracking-wide text-white/90">
          Illustrative data
        </span>
      </div>

      <dl className="relative mt-3 grid grid-cols-4">
        {platformStats.map((stat, index) => (
          <div key={stat.label} className={`px-2 text-center ${index > 0 ? "border-l border-white/20" : ""}`}>
            <dt className="sr-only">{stat.label}</dt>
            <dd>
              <span className="block text-[20px] font-extrabold leading-none sm:text-[24px]">{stat.value}</span>
              <span className="mt-1.5 block text-[11px] font-semibold text-white/90">{stat.label}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
