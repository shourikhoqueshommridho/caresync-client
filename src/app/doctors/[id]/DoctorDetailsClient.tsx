"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  RefreshCw,
  Star,
  Stethoscope,
  Video,
} from "lucide-react";
import {
  fetchAvailableSlotsRequest,
  formatConsultationModeLabel,
  formatSlotDateLabel,
  groupSlotsByDate,
  isSlotBookable,
  type SafeSlot,
} from "@/lib/booking";
import {
  fetchDoctorByIdRequest,
  fetchDoctorReviewsRequest,
  formatConsultationFee,
  getDoctorInitials,
  isValidObjectId,
  type PublicDoctor,
  type PublicReview,
} from "@/lib/doctor-directory";
import { bookAppointmentRoute, departmentRoute, routes } from "@/lib/routes";

interface DoctorDetailsClientProps {
  doctorId: string;
}

type DoctorLoadState =
  | {
      key: string;
      status: "success";
      doctor: PublicDoctor;
    }
  | {
      key: string;
      status: "not-found";
      message: string;
    }
  | {
      key: string;
      status: "error";
      message: string;
    };

type SlotsLoadState =
  | {
      key: string;
      status: "success";
      slots: SafeSlot[];
    }
  | {
      key: string;
      status: "error";
      message: string;
    };

type ReviewsLoadState =
  | {
      key: string;
      status: "success";
      reviews: PublicReview[];
      total: number;
    }
  | {
      key: string;
      status: "error";
      message: string;
    };

function formatReviewDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(parsed);
  } catch {
    return isoDate.slice(0, 10);
  }
}

export default function DoctorDetailsClient({
  doctorId,
}: DoctorDetailsClientProps) {
  const searchParams = useSearchParams();
  const [retryCount, setRetryCount] = useState(0);
  const [slotRetryCount, setSlotRetryCount] = useState(0);

  const normalizedId = doctorId.trim();
  const isIdValid = isValidObjectId(normalizedId);
  const doctorRequestKey = `${normalizedId}:${retryCount}`;
  const slotsRequestKey = `${normalizedId}:${retryCount}:${slotRetryCount}`;

  const [doctorState, setDoctorState] = useState<DoctorLoadState | null>(null);
  const [slotsState, setSlotsState] = useState<SlotsLoadState | null>(null);
  const [reviewsState, setReviewsState] = useState<ReviewsLoadState | null>(
    null,
  );

  // Build back-to-directory href preserving any query parameters passed along.
  const backQuery = searchParams.toString();
  const backToDirectoryHref = backQuery
    ? `${routes.specialistSearch}?${backQuery}`
    : routes.specialistSearch;

  useEffect(() => {
    if (!isIdValid) {
      return;
    }

    const controller = new AbortController();

    async function loadDoctor() {
      try {
        const result = await fetchDoctorByIdRequest(
          normalizedId,
          controller.signal,
        );
        if (controller.signal.aborted) {
          return;
        }

        if (!result.ok) {
          if (result.status === 404 || result.code === "DOCTOR_NOT_FOUND") {
            setDoctorState({
              key: doctorRequestKey,
              status: "not-found",
              message:
                "This specialist profile could not be found or is currently unavailable.",
            });
          } else {
            setDoctorState({
              key: doctorRequestKey,
              status: "error",
              message: result.message,
            });
          }
          return;
        }

        setDoctorState({
          key: doctorRequestKey,
          status: "success",
          doctor: result.data.doctor,
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setDoctorState({
          key: doctorRequestKey,
          status: "error",
          message:
            "Could not reach the CareSync server. Please check your connection and try again.",
        });
      }
    }

    void loadDoctor();

    return () => {
      controller.abort();
    };
  }, [doctorRequestKey, isIdValid, normalizedId]);

  useEffect(() => {
    if (!isIdValid) {
      return;
    }

    const controller = new AbortController();

    async function loadSlots() {
      try {
        const result = await fetchAvailableSlotsRequest(
          normalizedId,
          { limit: 100 },
          controller.signal,
        );
        if (controller.signal.aborted) {
          return;
        }

        if (!result.ok) {
          setSlotsState({
            key: slotsRequestKey,
            status: "error",
            message: result.message,
          });
          return;
        }

        const bookableSlots = result.data.slots.filter(isSlotBookable);
        setSlotsState({
          key: slotsRequestKey,
          status: "success",
          slots: bookableSlots,
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setSlotsState({
          key: slotsRequestKey,
          status: "error",
          message: "Could not load available time slots.",
        });
      }
    }

    void loadSlots();

    return () => {
      controller.abort();
    };
  }, [isIdValid, normalizedId, slotsRequestKey]);

  useEffect(() => {
    if (!isIdValid) {
      return;
    }

    const controller = new AbortController();

    async function loadReviews() {
      try {
        const result = await fetchDoctorReviewsRequest(
          normalizedId,
          { page: 1, limit: 10 },
          controller.signal,
        );
        if (controller.signal.aborted) {
          return;
        }

        if (!result.ok) {
          setReviewsState({
            key: doctorRequestKey,
            status: "error",
            message: result.message,
          });
          return;
        }

        setReviewsState({
          key: doctorRequestKey,
          status: "success",
          reviews: result.data.reviews,
          total: result.data.pagination.total,
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setReviewsState({
          key: doctorRequestKey,
          status: "error",
          message: "Could not load patient reviews.",
        });
      }
    }

    void loadReviews();

    return () => {
      controller.abort();
    };
  }, [doctorRequestKey, isIdValid, normalizedId]);

  if (!isIdValid) {
    return (
      <main className="mx-auto flex w-full max-w-[1140px] flex-1 flex-col items-center justify-center px-4 py-12 text-center sm:px-6">
        <div className="w-full max-w-md rounded-2xl border border-[#e3eaf6] bg-white p-7 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#fef2f2] text-red-600">
            <AlertCircle size={24} aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-[22px] font-extrabold tracking-[-0.02em] text-navy">
            Invalid Specialist Link
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-[#58698b]">
            The specialist identifier in this URL is not valid. Please choose a
            verified specialist from our directory.
          </p>
          <div className="mt-6">
            <Link
              href={backToDirectoryHref}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-primary px-5 text-[14px] font-bold text-white transition-colors hover:bg-blue-800 focus-visible:outline"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Back to Find Specialists
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const isDoctorLoading = !doctorState || doctorState.key !== doctorRequestKey;

  if (isDoctorLoading) {
    return (
      <main
        aria-busy="true"
        aria-label="Loading specialist details"
        className="mx-auto w-full max-w-[1140px] flex-1 px-4 py-5 sm:px-6 sm:py-7"
      >
        <div className="mb-4 h-4 w-56 animate-pulse rounded bg-[#e3eaf6]" />
        <section className="rounded-2xl border border-[#e3eaf6] bg-white p-4 sm:p-6">
          <div className="flex flex-col gap-5 md:flex-row md:items-start">
            <div className="aspect-[4/5] w-full shrink-0 animate-pulse rounded-xl bg-[#eaf1fc] sm:max-w-[260px] md:w-[240px]" />
            <div className="flex-1 space-y-3">
              <div className="h-6 w-28 animate-pulse rounded-full bg-[#edf3ff]" />
              <div className="h-8 w-64 animate-pulse rounded bg-[#e3eaf6]" />
              <div className="h-4 w-40 animate-pulse rounded bg-[#eef2fa]" />
              <div className="h-4 w-52 animate-pulse rounded bg-[#eef2fa]" />
              <div className="mt-4 flex flex-wrap gap-3">
                <div className="h-8 w-32 animate-pulse rounded-lg bg-[#f2f6fc]" />
                <div className="h-8 w-36 animate-pulse rounded-lg bg-[#f2f6fc]" />
              </div>
            </div>
          </div>
        </section>
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_350px] lg:items-start">
          <div className="space-y-5">
            <div className="h-36 animate-pulse rounded-2xl border border-[#e3eaf6] bg-white" />
            <div className="h-28 animate-pulse rounded-2xl border border-[#e3eaf6] bg-white" />
          </div>
          <div className="h-80 animate-pulse rounded-2xl border border-[#dce6f7] bg-white" />
        </div>
      </main>
    );
  }

  if (doctorState.status === "not-found") {
    return (
      <main className="mx-auto flex w-full max-w-[1140px] flex-1 flex-col items-center justify-center px-4 py-12 text-center sm:px-6">
        <div className="w-full max-w-md rounded-2xl border border-[#e3eaf6] bg-white p-7 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#eef4ff] text-primary">
            <Stethoscope size={24} aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-[22px] font-extrabold tracking-[-0.02em] text-navy">
            Specialist Not Found
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-[#58698b]">
            {doctorState.message}
          </p>
          <div className="mt-6">
            <Link
              href={backToDirectoryHref}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-primary px-5 text-[14px] font-bold text-white transition-colors hover:bg-blue-800 focus-visible:outline"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Browse Specialists
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (doctorState.status === "error") {
    return (
      <main className="mx-auto flex w-full max-w-[1140px] flex-1 flex-col items-center justify-center px-4 py-12 text-center sm:px-6">
        <div className="w-full max-w-md rounded-2xl border border-[#fecaca] bg-white p-7 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#fef2f2] text-red-600">
            <AlertCircle size={24} aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-[22px] font-extrabold tracking-[-0.02em] text-navy">
            Unable to Load Profile
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-[#58698b]">
            {doctorState.message}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-primary px-5 text-[14px] font-bold text-white transition-colors hover:bg-blue-800 focus-visible:outline"
            >
              <RefreshCw size={15} aria-hidden="true" />
              Retry
            </button>
            <Link
              href={backToDirectoryHref}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#d6e0f0] bg-white px-5 text-[14px] font-bold text-navy transition-colors hover:bg-[#f4f7fc] focus-visible:outline"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              Find Specialists
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const { doctor } = doctorState;
  const bookingHref = bookAppointmentRoute(doctor.id);
  const feeLabel = formatConsultationFee(
    doctor.consultationFeeMinorUnits,
    doctor.currency,
  );
  const initials = getDoctorInitials(doctor.name);

  const isSlotsLoading = !slotsState || slotsState.key !== slotsRequestKey;
  const availableSlots =
    slotsState && slotsState.key === slotsRequestKey && slotsState.status === "success"
      ? slotsState.slots
      : [];
  const groupedSlots = groupSlotsByDate(availableSlots);
  const firstGroup = groupedSlots[0];
  const uniqueModes = Array.from(
    new Set(availableSlots.flatMap((slot) => slot.consultationModes)),
  );
  const primaryTimezone = availableSlots[0]?.timezone;

  const isReviewsLoading =
    !reviewsState || reviewsState.key !== doctorRequestKey;
  const reviews =
    reviewsState &&
    reviewsState.key === doctorRequestKey &&
    reviewsState.status === "success"
      ? reviewsState.reviews
      : [];
  const totalReviews =
    reviewsState &&
    reviewsState.key === doctorRequestKey &&
    reviewsState.status === "success"
      ? reviewsState.total
      : 0;
  const averageRating =
    reviews.length > 0
      ? reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length
      : null;

  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 py-5 sm:px-6 sm:py-7">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-4 flex flex-wrap items-center gap-2 text-[12px] font-medium text-[#58698b]"
      >
        <Link
          href={backToDirectoryHref}
          className="inline-flex items-center gap-1.5 font-semibold text-primary transition-colors hover:text-blue-800 focus-visible:outline"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Find Specialists
        </Link>
        {doctor.department && (
          <>
            <span aria-hidden="true">/</span>
            <Link
              href={departmentRoute(doctor.department.slug)}
              className="transition-colors hover:text-primary focus-visible:outline"
            >
              {doctor.department.name}
            </Link>
          </>
        )}
        <span aria-hidden="true">/</span>
        <span className="font-semibold text-navy">{doctor.name}</span>
      </nav>

      {/* Hero Profile Card */}
      <section className="card-surface rounded-2xl border border-[#e3eaf6] bg-white p-4 sm:p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-start">
          <div className="relative flex aspect-[4/5] w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#eaf1fc] to-[#d9e7ff] sm:max-w-[260px] md:w-[240px]">
            {doctor.profileImage ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={doctor.profileImage}
                alt={doctor.name}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <span
                aria-hidden="true"
                className="text-[48px] font-extrabold tracking-tight text-[#174ca7]"
              >
                {initials}
              </span>
            )}
            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-white/90 bg-white/95 px-2.5 py-1 text-[10px] font-bold text-[#1e4386] shadow-sm">
              <BadgeCheck
                size={13}
                className="text-primary"
                aria-hidden="true"
              />
              Verified specialist
            </span>
          </div>

          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                {doctor.department && (
                  <Link
                    href={departmentRoute(doctor.department.slug)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#edf3ff] px-2.5 py-1 text-[11px] font-bold text-[#174ca7] transition-colors hover:bg-[#dfe9ff]"
                  >
                    <Stethoscope size={12} aria-hidden="true" />
                    {doctor.department.name}
                  </Link>
                )}
                <h1 className="mt-2 text-[24px] font-extrabold leading-tight tracking-[-0.025em] text-navy sm:text-[28px]">
                  {doctor.name}
                </h1>
                {doctor.specialties.length > 0 && (
                  <p className="mt-0.5 text-[14px] font-semibold text-slate-ink">
                    {doctor.specialties.slice(0, 3).join(" · ")}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] px-4 py-2.5 text-left md:text-right">
                <p className="text-[11px] font-semibold text-[#58698b]">
                  Consultation fee
                </p>
                <p className="text-[22px] font-extrabold leading-tight text-navy">
                  {feeLabel}
                  {doctor.consultationFeeMinorUnits !== undefined && (
                    <span className="text-[12px] font-semibold text-[#58698b]">
                      {" "}
                      / session
                    </span>
                  )}
                </p>
              </div>
            </div>

            {/* Key details row */}
            <div className="mt-4 flex flex-wrap items-center gap-3 text-[12px]">
              {averageRating !== null && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#fff8e6] px-2.5 py-1.5 font-bold text-[#92400e]">
                  <Star
                    size={14}
                    className="fill-amber-400 text-amber-400"
                    aria-hidden="true"
                  />
                  {averageRating.toFixed(1)}
                  <span className="font-medium text-[#92400e]/85">
                    ({totalReviews}{" "}
                    {totalReviews === 1 ? "review" : "reviews"})
                  </span>
                </span>
              )}
              {doctor.location && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#f2f6fc] px-2.5 py-1.5 font-semibold text-slate-ink">
                  <MapPin
                    size={14}
                    className="text-primary"
                    aria-hidden="true"
                  />
                  {doctor.location}
                </span>
              )}
              {primaryTimezone && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#f2f6fc] px-2.5 py-1.5 font-semibold text-slate-ink">
                  <Clock
                    size={14}
                    className="text-primary"
                    aria-hidden="true"
                  />
                  {primaryTimezone}
                </span>
              )}
            </div>

            {/* Available consultation modes derived from live slots */}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {uniqueModes.map((mode) => (
                <span
                  key={mode}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#d6e4ff] bg-[#f4f8ff] px-3 py-1 text-[11px] font-bold text-[#174ca7]"
                >
                  {mode === "video" ? (
                    <Video size={13} aria-hidden="true" />
                  ) : (
                    <Building2 size={13} aria-hidden="true" />
                  )}
                  {formatConsultationModeLabel(mode)}
                </span>
              ))}

              <div className="mt-2 flex w-full flex-wrap items-center gap-2 sm:ml-auto sm:mt-0 sm:w-auto">
                <Link
                  href={bookingHref}
                  className="inline-flex min-h-[42px] w-full items-center justify-center rounded-xl bg-primary px-6 text-[14px] font-bold text-white shadow-sm transition-colors hover:bg-blue-800 focus-visible:outline sm:w-auto"
                >
                  Book Appointment
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-column Content */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_350px] lg:items-start">
        {/* Left details column */}
        <div className="space-y-5">
          {doctor.bio && (
            <section className="rounded-2xl border border-[#e3eaf6] bg-white p-5">
              <h2 className="text-[17px] font-extrabold text-navy">
                About {doctor.name}
              </h2>
              <p className="mt-2.5 whitespace-pre-line text-[14px] leading-relaxed text-slate-ink/95">
                {doctor.bio}
              </p>
            </section>
          )}

          {doctor.specialties.length > 0 && (
            <section className="rounded-2xl border border-[#e3eaf6] bg-white p-5">
              <h2 className="text-[17px] font-extrabold text-navy">
                Areas of Focus
              </h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {doctor.specialties.map((item) => (
                  <li
                    key={item}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#dce6f7] bg-[#f5f8ff] px-3 py-1.5 text-[12px] font-semibold text-navy"
                  >
                    <CheckCircle2
                      size={13}
                      className="text-primary"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Approved Patient Reviews */}
          <section className="rounded-2xl border border-[#e3eaf6] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[17px] font-extrabold text-navy">
                Patient Reviews
              </h2>
              {totalReviews > 0 && (
                <span className="text-[12px] font-semibold text-[#58698b]">
                  {totalReviews} approved{" "}
                  {totalReviews === 1 ? "review" : "reviews"}
                </span>
              )}
            </div>

            {isReviewsLoading ? (
              <div className="mt-4 space-y-3" aria-busy="true">
                <div className="h-16 animate-pulse rounded-xl bg-[#f4f7fc]" />
                <div className="h-16 animate-pulse rounded-xl bg-[#f4f7fc]" />
              </div>
            ) : reviewsState.status === "error" ? (
              <p className="mt-3 text-[13px] text-[#58698b]">
                {reviewsState.message}
              </p>
            ) : reviews.length === 0 ? (
              <p className="mt-3 text-[13px] text-[#58698b]">
                No approved patient reviews yet.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {reviews.map((review) => (
                  <li
                    key={review.id}
                    className="rounded-xl border border-[#e8eef8] bg-[#f9fbff] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1 text-[12px] font-bold text-[#92400e]"
                        aria-label={`${review.rating} out of 5 stars`}
                      >
                        <Star
                          size={13}
                          className="fill-amber-400 text-amber-400"
                          aria-hidden="true"
                        />
                        {review.rating.toFixed(1)} / 5
                      </span>
                      <span className="text-[11px] font-medium text-[#6c7b99]">
                        {formatReviewDate(review.createdAt)}
                      </span>
                    </div>
                    {review.reviewText && (
                      <p className="mt-2 text-[13px] leading-relaxed text-slate-ink">
                        {review.reviewText}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right sticky schedule & booking panel */}
        <aside className="rounded-2xl border border-[#dce6f7] bg-white p-5 shadow-[0_10px_30px_-20px_rgba(9,30,92,0.35)] lg:sticky lg:top-5">
          <div className="flex items-center justify-between gap-2 border-b border-[#eaf0fa] pb-3.5">
            <div>
              <h2 className="text-[16px] font-extrabold text-navy">
                Available Schedule
              </h2>
              <p className="mt-0.5 text-[11px] font-medium text-[#58698b]">
                Live openings · select a time to book
              </p>
            </div>
            <CalendarDays
              size={18}
              className="shrink-0 text-primary"
              aria-hidden="true"
            />
          </div>

          <div className="mt-4">
            {isSlotsLoading ? (
              <div className="space-y-3" aria-busy="true">
                <div className="h-4 w-32 animate-pulse rounded bg-[#e3eaf6]" />
                <div className="grid grid-cols-2 gap-2">
                  <div className="h-9 animate-pulse rounded-lg bg-[#eef4ff]" />
                  <div className="h-9 animate-pulse rounded-lg bg-[#eef4ff]" />
                  <div className="h-9 animate-pulse rounded-lg bg-[#eef4ff]" />
                  <div className="h-9 animate-pulse rounded-lg bg-[#eef4ff]" />
                </div>
              </div>
            ) : slotsState.status === "error" ? (
              <div className="rounded-xl border border-[#fecaca] bg-[#fef2f2] p-3.5 text-center">
                <p className="text-[12px] font-medium text-red-700">
                  {slotsState.message}
                </p>
                <button
                  type="button"
                  onClick={() => setSlotRetryCount((count) => count + 1)}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-[12px] font-bold text-red-700 transition-colors hover:bg-red-50"
                >
                  <RefreshCw size={12} aria-hidden="true" />
                  Retry slots
                </button>
              </div>
            ) : groupedSlots.length === 0 ? (
              <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4 text-center">
                <p className="text-[13px] font-semibold text-navy">
                  No open slots right now
                </p>
                <p className="mt-1 text-[12px] text-[#58698b]">
                  This specialist has no upcoming available appointment slots
                  published yet.
                </p>
              </div>
            ) : (
              <div className="max-h-[380px] space-y-4 overflow-y-auto pr-1">
                {groupedSlots.slice(0, 6).map((group) => (
                  <div key={group.date}>
                    <h3 className="text-[12px] font-bold text-navy">
                      {formatSlotDateLabel(group.date)}
                    </h3>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {group.slots.map((slot) => (
                        <Link
                          key={slot.id}
                          href={`${bookingHref}?date=${encodeURIComponent(slot.date)}&slot=${encodeURIComponent(slot.id)}`}
                          className="rounded-lg border border-[#cfe0ff] bg-[#f4f8ff] px-2.5 py-2 text-center text-[12px] font-bold text-[#174ca7] transition-colors hover:border-primary hover:bg-primary hover:text-white focus-visible:outline"
                        >
                          {slot.startTime}
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 border-t border-[#eaf0fa] pt-4">
            {firstGroup && (
              <div className="mb-3 flex items-center justify-between text-[13px]">
                <span className="font-semibold text-[#58698b]">
                  Next opening
                </span>
                <span className="font-bold text-[#256f4d]">
                  {formatSlotDateLabel(firstGroup.date)}
                </span>
              </div>
            )}
            <Link
              href={bookingHref}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-primary px-4 text-[14px] font-bold text-white shadow-sm transition-colors hover:bg-blue-800 focus-visible:outline"
            >
              Book Appointment
            </Link>
            <p className="mt-2.5 text-center text-[11px] leading-relaxed text-[#58698b]">
              Requires a patient account. Selecting a slot reserves it pending
              payment verification.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
