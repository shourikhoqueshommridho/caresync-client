"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  RefreshCw,
  Star,
  Stethoscope,
  Video,
} from "lucide-react";
import {
  fetchFeaturedDoctorsRequest,
  formatConsultationFee,
  getDoctorInitials,
  type FeaturedDoctor,
} from "@/lib/doctor-directory";
import { doctorDetailsRoute, routes } from "@/lib/routes";
import { SectionHeading, ViewAllLink } from "./ui/SectionHeading";

const FEATURED_DOCTORS_LIMIT = 4;

type FeaturedDoctorsState =
  | { status: "loading" }
  | { status: "success"; doctors: FeaturedDoctor[] }
  | { status: "error"; message: string };

function isSafeImageUrl(url: string | undefined): url is string {
  if (!url) return false;
  return (
    url.startsWith("https://") ||
    url.startsWith("http://") ||
    url.startsWith("/")
  );
}

function formatModesLabel(modes: FeaturedDoctor["consultationModes"]): string | null {
  const hasVideo = modes.includes("video");
  const hasInPerson = modes.includes("in-person");
  if (hasVideo && hasInPerson) return "Video & In-Person";
  if (hasVideo) return "Video";
  if (hasInPerson) return "In-Person";
  return null;
}

function FeaturedDoctorAvatar({ doctor }: { doctor: FeaturedDoctor }) {
  const [imageFailed, setImageFailed] = useState(false);

  if (isSafeImageUrl(doctor.profileImage) && !imageFailed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={doctor.profileImage}
        alt={doctor.name}
        onError={() => setImageFailed(true)}
        className="h-full w-full object-cover object-top transition-transform duration-200 group-hover:scale-[1.03]"
      />
    );
  }

  return (
    <div
      className="flex h-full w-full items-center justify-center bg-[#edf3ff] text-lg font-extrabold text-[#263681]"
      aria-hidden="true"
    >
      {getDoctorInitials(doctor.name)}
    </div>
  );
}

function FeaturedDoctorSkeleton() {
  return (
    <ul
      className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      aria-label="Loading featured specialists"
      aria-busy="true"
    >
      {Array.from({ length: FEATURED_DOCTORS_LIMIT }).map((_, index) => (
        <li
          key={index}
          className="flex h-full flex-col overflow-hidden rounded-xl border border-[#e9eef8] bg-white p-1.5"
        >
          <div className="aspect-[4/5] w-full shrink-0 animate-pulse rounded-lg bg-[#eef1f9]" />
          <div className="flex flex-1 flex-col gap-1.5 px-1 pb-1 pt-2">
            <div className="h-3 w-4/5 animate-pulse rounded bg-[#e2e8f0]" />
            <div className="h-2.5 w-3/5 animate-pulse rounded bg-[#eef1f9]" />
            <div className="h-2.5 w-1/2 animate-pulse rounded bg-[#eef1f9]" />
            <div className="mt-auto h-2.5 w-2/3 animate-pulse rounded bg-[#eef1f9]" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function Specialists() {
  const [state, setState] = useState<FeaturedDoctorsState>({ status: "loading" });
  const [reloadTick, setReloadTick] = useState(0);

  const handleRetry = useCallback(() => {
    setState({ status: "loading" });
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadFeaturedDoctors() {
      try {
        const result = await fetchFeaturedDoctorsRequest(
          FEATURED_DOCTORS_LIMIT,
          controller.signal,
        );
        if (controller.signal.aborted) return;

        if (!result.ok) {
          setState({
            status: "error",
            message: "Unable to load featured specialists right now.",
          });
          return;
        }

        setState({
          status: "success",
          doctors: result.data.doctors,
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        if (controller.signal.aborted) return;
        setState({
          status: "error",
          message: "Unable to load featured specialists right now.",
        });
      }
    }

    void loadFeaturedDoctors();
    return () => controller.abort();
  }, [reloadTick]);

  return (
    <section
      id="specialists"
      aria-labelledby="specialists-heading"
      className="card-surface scroll-mt-4 rounded-2xl p-3"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <SectionHeading
            id="specialists-heading"
            icon={<Star size={18} className="fill-amber-400 text-amber-400" />}
            title="Featured Medical Specialists"
          />
        </div>
        <ViewAllLink />
      </div>

      {state.status === "loading" && <FeaturedDoctorSkeleton />}

      {state.status === "error" && (
        <div
          role="alert"
          className="flex flex-col items-center justify-center rounded-xl border border-[#f1b8c2] bg-[#fff1f3] px-4 py-8 text-center"
        >
          <AlertCircle size={22} className="text-[#98263d]" aria-hidden="true" />
          <p className="mt-2 text-[13px] font-bold text-[#98263d]">{state.message}</p>
          <p className="mt-1 text-[11px] font-medium text-[#7f1d32]/80">
            Please try again in a moment.
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#e39baa] bg-white px-3 py-1.5 text-[11px] font-bold text-[#98263d] transition-colors hover:bg-[#fff8f9] focus-visible:outline"
          >
            <RefreshCw size={12} aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {state.status === "success" && state.doctors.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#e9eef8] bg-white px-4 py-8 text-center">
          <Stethoscope size={24} className="text-[#64748b]" aria-hidden="true" />
          <p className="mt-2 text-[13px] font-bold text-navy">
            No verified specialists featured yet
          </p>
          <p className="mt-1 max-w-sm text-[11px] font-medium text-slate-ink/80">
            Approved doctors will appear here once their professional profiles are verified.
          </p>
          <Link
            href={routes.specialistSearch}
            className="mt-3 inline-flex items-center rounded-lg bg-[#edf3ff] px-3 py-1.5 text-[11px] font-bold text-[#263681] transition-colors hover:bg-[#dce7ff] focus-visible:outline"
          >
            Browse Specialists
          </Link>
        </div>
      )}

      {state.status === "success" && state.doctors.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {state.doctors.map((doctor) => {
            const primarySubtitle =
              doctor.designation ??
              doctor.department?.name ??
              doctor.specialties[0] ??
              "Medical Specialist";
            const modesLabel = formatModesLabel(doctor.consultationModes);
            const hasFee =
              doctor.consultationFeeMinorUnits !== undefined &&
              doctor.currency !== undefined;

            return (
              <li key={doctor.id} className="flex h-full">
                <Link
                  href={doctorDetailsRoute(doctor.id)}
                  className="group flex h-full w-full flex-col overflow-hidden rounded-xl border border-[#e9eef8] bg-white p-1.5 transition-shadow hover:border-[#cddcff] hover:shadow-[0_10px_24px_-18px_rgba(9,30,92,0.45)] focus-visible:outline"
                >
                  <div className="relative aspect-[4/5] w-full shrink-0 overflow-hidden rounded-lg bg-[#eef1f9]">
                    <FeaturedDoctorAvatar doctor={doctor} />
                    <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 shadow-sm">
                      <BadgeCheck
                        size={11}
                        className="text-emerald-500"
                        aria-hidden="true"
                      />
                      Verified
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col px-1 pb-0.5 pt-1.5">
                    <h3 className="truncate text-[11px] font-extrabold text-navy transition-colors group-hover:text-primary">
                      {doctor.name}
                    </h3>
                    <p className="mt-0.5 truncate text-[10px] font-semibold text-slate-ink/90">
                      {primarySubtitle}
                    </p>
                    {doctor.yearsOfExperience !== undefined && (
                      <p className="mt-0.5 truncate text-[10px] font-semibold text-slate-ink/80">
                        {doctor.yearsOfExperience}{" "}
                        {doctor.yearsOfExperience === 1 ? "yr" : "yrs"} experience
                      </p>
                    )}
                    <div className="mt-auto flex flex-col gap-0.5 pt-1">
                      {modesLabel && (
                        <p className="flex items-center gap-1 truncate text-[9.5px] font-semibold text-[#174ca7]">
                          {doctor.consultationModes.includes("video") ? (
                            <Video size={10} aria-hidden="true" />
                          ) : (
                            <Building2 size={10} aria-hidden="true" />
                          )}
                          <span className="truncate">{modesLabel}</span>
                        </p>
                      )}
                      {hasFee && doctor.currency !== undefined && (
                        <p className="truncate text-[10px] font-bold text-navy">
                          {formatConsultationFee(
                            doctor.consultationFeeMinorUnits,
                            doctor.currency,
                          )}
                        </p>
                      )}
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
