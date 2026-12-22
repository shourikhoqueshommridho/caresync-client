import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, Star } from "lucide-react";
import { doctorDetailsRoute } from "@/lib/routes";
import { specialists } from "./data";
import { SectionHeading, ViewAllLink } from "./ui/SectionHeading";

export default function Specialists() {
  return (
    <section id="specialists" aria-labelledby="specialists-heading" className="card-surface scroll-mt-4 rounded-2xl p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <SectionHeading
            id="specialists-heading"
            icon={<Star size={18} className="fill-amber-400 text-amber-400" />}
            title="Featured Medical Specialists"
          />
          <span className="rounded-full bg-[#edf3ff] px-2 py-0.5 text-[10px] font-bold text-[#263681]">
            Demo profiles
          </span>
        </div>
        <ViewAllLink />
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {specialists.map((doctor) => (
          <li key={doctor.id} className="flex h-full">
            <Link
              href={doctorDetailsRoute(doctor.id)}
              className="group flex h-full w-full flex-col overflow-hidden rounded-xl border border-[#e9eef8] bg-white p-1.5 transition-shadow hover:border-[#cddcff] hover:shadow-[0_10px_24px_-18px_rgba(9,30,92,0.45)] focus-visible:outline"
            >
              <div className="relative aspect-[4/5] w-full shrink-0 overflow-hidden rounded-lg bg-[#eef1f9]">
                <Image
                  src={doctor.image}
                  alt={`${doctor.name} - ${doctor.specialty}`}
                  fill
                  loading="eager"
                  sizes="(max-width: 640px) 50vw, 220px"
                  className="object-cover object-top transition-transform duration-200 group-hover:scale-[1.03]"
                />
                <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 shadow-sm">
                  <BadgeCheck size={11} className="text-emerald-500" aria-hidden="true" />
                  Verified
                </span>
              </div>

              <div className="flex flex-1 flex-col px-1 pb-0.5 pt-1.5">
                <h3 className="truncate text-[11px] font-extrabold text-navy transition-colors group-hover:text-primary">
                  {doctor.name}
                </h3>
                <p className="mt-0.5 truncate text-[10px] font-semibold text-slate-ink/90">{doctor.specialty}</p>
                <p className="mt-0.5 truncate text-[10px] font-semibold text-slate-ink/90">{doctor.experience}</p>
                <p className="mt-auto flex items-center gap-1 pt-1 text-[10px] font-bold text-[#92400e]">
                  <Star size={11} className="fill-amber-400 text-amber-400" aria-hidden="true" />
                  {doctor.rating.toFixed(1)} ({doctor.reviews})
                  <span className="sr-only">rating</span>
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
