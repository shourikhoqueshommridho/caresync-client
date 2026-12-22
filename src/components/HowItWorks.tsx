import { ArrowDown, ArrowLeft, ArrowRight, CirclePlay } from "lucide-react";
import { workflowSteps } from "./data";

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="card-surface scroll-mt-4 mt-4 flex flex-col gap-4 rounded-2xl px-5 py-3 lg:flex-row lg:items-center"
    >
      <div className="flex shrink-0 items-center gap-3 lg:w-[305px]">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#e7efff] text-primary">
          <CirclePlay size={22} aria-hidden="true" />
        </span>
        <div>
          <h2 id="how-it-works-heading" className="text-[15px] font-extrabold tracking-tight text-navy">
            How CareSync Works
          </h2>
          <p className="mt-0.5 text-[11px] font-semibold text-slate-ink/90">
            Get quality healthcare in just 4 simple steps
          </p>
        </div>
      </div>

      <ol className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2 xl:flex xl:items-center xl:gap-2">
        {workflowSteps.map(({ number, title, description, icon: Icon }, index) => (
          <li
            key={number}
            className={`flex flex-col items-start gap-2 sm:gap-2 xl:flex-row xl:items-center xl:flex-1 ${
              index === 1
                ? "sm:flex-col sm:items-start"
                : index === 2
                  ? "sm:col-start-2 sm:row-start-2 sm:flex-row sm:items-center"
                  : index === 3
                    ? "sm:col-start-1 sm:row-start-2 sm:flex-row sm:items-center"
                    : "sm:flex-row sm:items-center"
            }`}
          >
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#e7efff] text-[13px] font-extrabold text-primary">
                {number}
              </span>
              <Icon size={22} className="shrink-0 text-blue-500" strokeWidth={2} aria-hidden="true" />
              <div className="min-w-0">
                <h3 className="truncate text-[12px] font-extrabold text-navy">{title}</h3>
                <p className="text-[10.5px] font-semibold text-slate-ink/90 sm:truncate">{description}</p>
              </div>
            </div>
            {index < workflowSteps.length - 1 && (
              <>
                <ArrowDown
                  size={16}
                  className={`ml-5 text-slate-ink/60 ${index === 1 ? "hidden sm:block xl:hidden" : "sm:hidden"}`}
                  aria-hidden="true"
                />
                {index === 0 && (
                  <ArrowRight size={16} className="hidden shrink-0 text-slate-ink/60 sm:block xl:hidden" aria-hidden="true" />
                )}
                {index === 2 && (
                  <ArrowLeft size={16} className="hidden shrink-0 text-slate-ink/60 sm:block xl:hidden" aria-hidden="true" />
                )}
                <ArrowRight size={18} className="hidden shrink-0 text-slate-ink/60 xl:block" aria-hidden="true" />
              </>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
