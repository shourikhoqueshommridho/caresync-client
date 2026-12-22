"use client";

import Link from "next/link";
import { useState } from "react";
import { BadgeCheck, Building2, Heart, MapPin, Stethoscope } from "lucide-react";
import { formatConsultationFee, type PublicDoctor } from "@/lib/doctor-directory";
import { bookAppointmentRoute, doctorDetailsRoute } from "@/lib/routes";

type SpecialistCardProps = {
  doctor: PublicDoctor;
  saved: boolean;
  onToggleSaved: (id: string) => void;
};

function getDoctorInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0 && part.toLowerCase() !== "dr." && part.toLowerCase() !== "dr");
  const source = parts.length > 0 ? parts : name.trim().split(/\s+/);
  return source
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "DR";
}

export default function SpecialistCard({ doctor, saved, onToggleSaved }: SpecialistCardProps) {
  const [imageError, setImageError] = useState(false);
  const detailsHref = doctorDetailsRoute(doctor.id);
  const bookingHref = bookAppointmentRoute(doctor.id);
  const showImage = Boolean(doctor.profileImage) && !imageError;
  const visibleSpecialties = doctor.specialties.slice(0, 3);
  const extraSpecialtiesCount = Math.max(0, doctor.specialties.length - visibleSpecialties.length);
  const feeLabel = formatConsultationFee(doctor.consultationFeeMinorUnits, doctor.currency);

  return (
    <article
      aria-labelledby={`specialist-name-${doctor.id}`}
      className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-[#e7edf7] bg-white shadow-[0_7px_22px_-18px_rgba(9,30,92,0.5)] transition-shadow hover:shadow-[0_12px_28px_-18px_rgba(9,30,92,0.38)]"
    >
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[#eaf1fc]">
        <Link href={detailsHref} className="block h-full w-full focus-visible:outline" tabIndex={-1} aria-hidden="true">
          {showImage ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={doctor.profileImage}
              alt={doctor.name}
              onError={() => setImageError(true)}
              className="h-full w-full object-cover object-top transition-transform duration-200 hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-[linear-gradient(135deg,#e6f0ff_0%,#dce8fe_100%)] text-primary">
              <span className="flex size-16 items-center justify-center rounded-full bg-white text-[20px] font-extrabold tracking-tight text-navy shadow-sm">
                {getDoctorInitials(doctor.name)}
              </span>
              <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-[#47608d]">
                <Stethoscope size={12} aria-hidden="true" />
                CareSync Specialist
              </span>
            </div>
          )}
        </Link>
        <span className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1 rounded-full border border-white/90 bg-white/95 px-2 py-1 text-[9px] font-bold text-[#174ca7] shadow-sm">
          <BadgeCheck size={12} className="text-primary" aria-hidden="true" />
          Verified
        </span>
        <button
          type="button"
          onClick={() => onToggleSaved(doctor.id)}
          aria-label={saved ? `Remove ${doctor.name} from saved specialists` : `Save ${doctor.name}`}
          aria-pressed={saved}
          className="absolute right-2 top-2 inline-flex size-7 cursor-pointer items-center justify-center rounded-full bg-white/95 text-[#34517f] shadow-sm transition-colors hover:bg-white hover:text-rose-600 focus-visible:outline"
        >
          <Heart size={15} className={saved ? "fill-rose-500 text-rose-500" : ""} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-1 flex-col px-3.5 pb-3 pt-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2
              id={`specialist-name-${doctor.id}`}
              className="truncate text-[14px] font-extrabold leading-tight text-navy"
            >
              <Link href={detailsHref} className="transition-colors hover:text-primary focus-visible:outline">
                {doctor.name}
              </Link>
            </h2>
            {doctor.department ? (
              <p className="mt-1 inline-flex max-w-full items-center gap-1 truncate text-[11px] font-semibold text-primary">
                <Building2 size={11} className="shrink-0" aria-hidden="true" />
                <span className="truncate">{doctor.department.name}</span>
              </p>
            ) : (
              <p className="mt-1 text-[11px] font-medium text-slate-ink/75">General Specialist</p>
            )}
          </div>
          {doctor.location && (
            <span className="inline-flex max-w-[115px] shrink-0 items-center gap-1 truncate rounded-full bg-[#f0f5ff] px-2 py-1 text-[9px] font-semibold text-[#3d5485]">
              <MapPin size={10} className="shrink-0" aria-hidden="true" />
              <span className="truncate">{doctor.location}</span>
            </span>
          )}
        </div>

        {doctor.bio && (
          <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-slate-ink/90">
            {doctor.bio}
          </p>
        )}

        {visibleSpecialties.length > 0 && (
          <ul className="mt-2.5 flex flex-wrap gap-1" aria-label="Specialties">
            {visibleSpecialties.map((specialty) => (
              <li
                key={specialty}
                className="rounded-md bg-[#f2f6ff] px-2 py-0.5 text-[10px] font-semibold text-[#2d4a7c]"
              >
                {specialty}
              </li>
            ))}
            {extraSpecialtiesCount > 0 && (
              <li className="rounded-md bg-[#edf2fa] px-2 py-0.5 text-[10px] font-semibold text-[#58698b]">
                +{extraSpecialtiesCount} more
              </li>
            )}
          </ul>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-[11px]">
          <span className="font-medium text-slate-ink/80">Consultation fee</span>
          <span className="font-extrabold text-navy">{feeLabel}</span>
        </div>
      </div>

      <div className="border-t border-[#d9e7ff] bg-[#eaf2ff] px-3 py-2">
        <div className="flex items-center justify-between gap-1">
          <Link
            href={detailsHref}
            className="w-fit whitespace-nowrap rounded-md px-1.5 py-1 text-[10px] font-bold text-[#174ca7] transition-colors hover:bg-white/75 focus-visible:outline"
          >
            View Details
          </Link>
          <Link
            href={bookingHref}
            className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-md px-1.5 py-1.5 text-[10px] font-bold text-[#174ca7] transition-colors hover:bg-white/85 hover:text-primary focus-visible:outline"
          >
            Book Appointment <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
