"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Building2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  RefreshCw,
  Stethoscope,
  Video,
} from "lucide-react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import type { PaginationMeta } from "@/lib/admin";
import {
  fetchDepartmentBySlugRequest,
  fetchDoctorsRequest,
  formatConsultationFee,
  getDoctorInitials,
  type PublicDepartment,
  type PublicDoctor,
} from "@/lib/doctor-directory";
import { doctorDetailsRoute, routes } from "@/lib/routes";

const DOCTORS_PER_PAGE = 12;

type DirectoryLoadState =
  | { status: "loading" }
  | { status: "not_found"; message: string }
  | { status: "error"; message: string }
  | {
      status: "success";
      department: PublicDepartment;
      doctors: PublicDoctor[];
      pagination: PaginationMeta;
    };

function isSafeImageUrl(url: string | undefined): url is string {
  if (!url) return false;
  return (
    url.startsWith("https://") ||
    url.startsWith("http://") ||
    url.startsWith("/")
  );
}

function formatModesLabel(
  modes: ReadonlyArray<"video" | "in-person"> | undefined,
): string | null {
  if (!modes || modes.length === 0) return null;
  const hasVideo = modes.includes("video");
  const hasInPerson = modes.includes("in-person");
  if (hasVideo && hasInPerson) return "Video & In-Person";
  if (hasVideo) return "Video";
  if (hasInPerson) return "In-Person";
  return null;
}

function DoctorAvatar({ doctor }: { doctor: PublicDoctor }) {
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
      className="flex h-full w-full items-center justify-center bg-[#edf3ff] text-2xl font-extrabold text-[#263681]"
      aria-hidden="true"
    >
      {getDoctorInitials(doctor.name)}
    </div>
  );
}

function DepartmentSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading department specialists">
      <div className="card-surface rounded-2xl p-6">
        <div className="h-3 w-28 animate-pulse rounded bg-[#e2e8f0]" />
        <div className="mt-3 h-8 w-64 animate-pulse rounded bg-[#e2e8f0]" />
        <div className="mt-2 h-4 w-full max-w-xl animate-pulse rounded bg-[#eef1f9]" />
      </div>

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <li
            key={index}
            className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#e9eef8] bg-white p-3"
          >
            <div className="aspect-[4/3] w-full animate-pulse rounded-xl bg-[#eef1f9]" />
            <div className="mt-3 flex flex-1 flex-col gap-2">
              <div className="h-4 w-3/4 animate-pulse rounded bg-[#e2e8f0]" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-[#eef1f9]" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-[#eef1f9]" />
              <div className="mt-auto h-4 w-1/3 animate-pulse rounded bg-[#e2e8f0]" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function DepartmentDirectoryClient({ slug }: { slug: string }) {
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);
  const [state, setState] = useState<DirectoryLoadState>({ status: "loading" });

  const handleRetry = useCallback(() => {
    setState({ status: "loading" });
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDepartmentDirectory() {
      setState({ status: "loading" });

      try {
        const [departmentResult, doctorsResult] = await Promise.all([
          fetchDepartmentBySlugRequest(slug, controller.signal),
          fetchDoctorsRequest(
            {
              page,
              limit: DOCTORS_PER_PAGE,
              department: slug,
              sort: "name",
            },
            controller.signal,
          ),
        ]);

        if (controller.signal.aborted) return;

        if (!departmentResult.ok) {
          if (departmentResult.status === 404) {
            setState({
              status: "not_found",
              message: "We could not find an active department matching this link.",
            });
            return;
          }
          setState({
            status: "error",
            message: "Unable to load this department directory right now.",
          });
          return;
        }

        if (!doctorsResult.ok) {
          setState({
            status: "error",
            message: "Unable to load specialists for this department right now.",
          });
          return;
        }

        setState({
          status: "success",
          department: departmentResult.data.department,
          doctors: doctorsResult.data.doctors,
          pagination: doctorsResult.data.pagination,
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        if (controller.signal.aborted) return;
        setState({
          status: "error",
          message: "Unable to load this department directory right now.",
        });
      }
    }

    void loadDepartmentDirectory();
    return () => controller.abort();
  }, [slug, page, reloadTick]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f8fafe] text-navy">
      <div className="hero-gradient relative overflow-hidden pb-6">
        <Navbar />
      </div>

      <main className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 lg:px-12">
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <Link
            href={routes.departments}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce6f7] bg-white px-3 py-1.5 text-xs font-bold text-[#263681] transition-colors hover:bg-[#eef4ff]"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            All Departments
          </Link>
        </div>

        {state.status === "loading" && <DepartmentSkeleton />}

        {state.status === "not_found" && (
          <section className="card-surface rounded-2xl px-6 py-12 text-center">
            <Stethoscope size={32} className="mx-auto text-[#64748b]" aria-hidden="true" />
            <h1 className="mt-3 text-xl font-extrabold text-navy">
              Department Not Found
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm font-medium text-slate-ink/85">
              {state.message}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={routes.departments}
                className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-primary/90"
              >
                Browse Departments
              </Link>
              <Link
                href={routes.specialistSearch}
                className="rounded-xl border border-[#dce6f7] bg-white px-4 py-2 text-xs font-bold text-[#263681] transition-colors hover:bg-[#eef4ff]"
              >
                Find All Specialists
              </Link>
            </div>
          </section>
        )}

        {state.status === "error" && (
          <section
            role="alert"
            className="rounded-2xl border border-[#f1b8c2] bg-[#fff1f3] px-6 py-12 text-center"
          >
            <AlertCircle size={32} className="mx-auto text-[#98263d]" aria-hidden="true" />
            <h1 className="mt-3 text-xl font-extrabold text-[#98263d]">
              Directory Unavailable
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm font-medium text-[#7f1d32]/85">
              {state.message} Please try again in a moment.
            </p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[#e39baa] bg-white px-4 py-2 text-xs font-bold text-[#98263d] transition-colors hover:bg-[#fff8f9]"
            >
              <RefreshCw size={14} aria-hidden="true" />
              Retry
            </button>
          </section>
        )}

        {state.status === "success" && (
          <div className="space-y-6">
            <header className="card-surface rounded-2xl p-6">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
                Department Directory
              </p>
              <div className="mt-1 flex flex-wrap items-baseline justify-between gap-3">
                <h1 className="text-2xl font-extrabold text-navy sm:text-3xl">
                  {state.department.name}
                </h1>
                <span className="rounded-full bg-[#edf3ff] px-3 py-1 text-xs font-bold text-[#263681]">
                  {state.pagination.total}{" "}
                  {state.pagination.total === 1 ? "Specialist" : "Specialists"}
                </span>
              </div>
              {state.department.description && (
                <p className="mt-2 max-w-3xl text-sm font-medium text-slate-ink/85">
                  {state.department.description}
                </p>
              )}
            </header>

            {state.doctors.length === 0 ? (
              <section className="card-surface rounded-2xl px-6 py-12 text-center">
                <Stethoscope
                  size={32}
                  className="mx-auto text-[#64748b]"
                  aria-hidden="true"
                />
                <h2 className="mt-3 text-lg font-extrabold text-navy">
                  No verified specialists in {state.department.name} yet
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm font-medium text-slate-ink/80">
                  Approved doctors assigned to {state.department.name} will appear here automatically.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <Link
                    href={routes.specialistSearch}
                    className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-primary/90"
                  >
                    Browse All Specialists
                  </Link>
                  <Link
                    href={routes.departments}
                    className="rounded-xl border border-[#dce6f7] bg-white px-4 py-2 text-xs font-bold text-[#263681] transition-colors hover:bg-[#eef4ff]"
                  >
                    Explore Other Departments
                  </Link>
                </div>
              </section>
            ) : (
              <>
                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {state.doctors.map((doctor) => {
                    const profile = doctor.professionalProfile;
                    const designation =
                      profile?.designation ??
                      doctor.department?.name ??
                      profile?.specialties?.[0] ??
                      doctor.specialties[0] ??
                      `${state.department.name} Specialist`;
                    const modesLabel = formatModesLabel(
                      profile?.consultationInfo?.consultationModes,
                    );
                    const feeMinorUnits =
                      profile?.consultationInfo?.consultationFeeMinorUnits ??
                      doctor.consultationFeeMinorUnits;
                    const currency =
                      profile?.consultationInfo?.consultationCurrency ??
                      doctor.currency;

                    return (
                      <li key={doctor.id} className="flex h-full">
                        <Link
                          href={doctorDetailsRoute(doctor.id)}
                          className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[#e9eef8] bg-white p-3 transition-shadow hover:border-[#cddcff] hover:shadow-[0_12px_28px_-18px_rgba(9,30,92,0.45)] focus-visible:outline"
                        >
                          <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-[#eef1f9]">
                            <DoctorAvatar doctor={doctor} />
                            {profile && (
                              <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold text-emerald-700 shadow-sm">
                                <BadgeCheck
                                  size={12}
                                  className="text-emerald-500"
                                  aria-hidden="true"
                                />
                                Verified
                              </span>
                            )}
                          </div>

                          <div className="mt-3 flex flex-1 flex-col">
                            <h2 className="truncate text-sm font-extrabold text-navy transition-colors group-hover:text-primary">
                              {doctor.name}
                            </h2>
                            <p className="mt-0.5 truncate text-xs font-semibold text-slate-ink/90">
                              {designation}
                            </p>

                            <div className="mt-2 space-y-1 text-[11px] font-medium text-slate-ink/80">
                              {profile?.yearsOfExperience !== undefined && (
                                <p>
                                  {profile.yearsOfExperience}{" "}
                                  {profile.yearsOfExperience === 1 ? "year" : "years"} experience
                                </p>
                              )}
                              {doctor.location && (
                                <p className="flex items-center gap-1 truncate">
                                  <MapPin size={12} className="shrink-0 text-[#64748b]" aria-hidden="true" />
                                  <span className="truncate">{doctor.location}</span>
                                </p>
                              )}
                              {modesLabel && (
                                <p className="flex items-center gap-1 font-semibold text-[#174ca7]">
                                  {profile?.consultationInfo?.consultationModes?.includes("video") ? (
                                    <Video size={12} className="shrink-0" aria-hidden="true" />
                                  ) : (
                                    <Building2 size={12} className="shrink-0" aria-hidden="true" />
                                  )}
                                  <span>{modesLabel}</span>
                                </p>
                              )}
                            </div>

                            <div className="mt-auto flex items-center justify-between border-t border-[#eef2f8] pt-2.5 text-xs">
                              <span className="font-extrabold text-navy">
                                {formatConsultationFee(feeMinorUnits, currency)}
                              </span>
                              <span className="font-bold text-primary group-hover:underline">
                                View Profile
                              </span>
                            </div>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>

                {state.pagination.totalPages > 1 && (
                  <nav
                    aria-label="Department specialists pagination"
                    className="flex items-center justify-center gap-3 pt-2"
                  >
                    <button
                      type="button"
                      onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                      disabled={!state.pagination.hasPrevPage}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#dce6f7] bg-white px-3 py-1.5 text-xs font-bold text-[#263681] transition-colors hover:bg-[#eef4ff] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <ChevronLeft size={14} aria-hidden="true" />
                      Previous
                    </button>
                    <span className="text-xs font-semibold text-slate-ink/85">
                      Page {state.pagination.page} of {state.pagination.totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPage((prev) => prev + 1)}
                      disabled={!state.pagination.hasNextPage}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#dce6f7] bg-white px-3 py-1.5 text-xs font-bold text-[#263681] transition-colors hover:bg-[#eef4ff] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Next
                      <ChevronRight size={14} aria-hidden="true" />
                    </button>
                  </nav>
                )}
              </>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
