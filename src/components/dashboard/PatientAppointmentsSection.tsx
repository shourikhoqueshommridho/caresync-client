"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  Ban,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Loader2,
  RefreshCw,
  Search,
  Video,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  formatConsultationModesLabel,
  formatSlotDateLabel,
  type AppointmentStatus,
  type SafeAppointment,
} from "@/lib/booking";
import { formatConsultationFee } from "@/lib/doctor-directory";
import {
  cancelPatientAppointmentRequest,
  fetchAppointmentByIdRequest,
  fetchPatientAppointmentsRequest,
  isAppointmentCancellable,
} from "@/lib/patient";
import { initiateSslcommerzPaymentRequest } from "@/lib/payments";
import { doctorDetailsRoute, routes } from "@/lib/routes";

type AppointmentsLoadState =
  | {
      key: string;
      status: "success";
      appointments: SafeAppointment[];
      total: number;
      totalPages: number;
      hasNextPage: boolean;
      hasPrevPage: boolean;
    }
  | { key: string; status: "error"; message: string };

type DetailsState =
  | { status: "loading" }
  | { status: "success"; appointment: SafeAppointment }
  | { status: "error"; message: string };

const STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: "" | AppointmentStatus;
  label: string;
}> = [
  { value: "", label: "All statuses" },
  { value: "PENDING_PAYMENT", label: "Pending Payment" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "EXPIRED", label: "Expired" },
];

const STATUS_BADGE_STYLES: Readonly<Record<AppointmentStatus, string>> = {
  PENDING_PAYMENT: "border-amber-200 bg-amber-50 text-amber-800",
  CONFIRMED: "border-[#cfe0ff] bg-[#eef4ff] text-[#174ca7]",
  IN_PROGRESS: "border-teal-200 bg-teal-50 text-teal-800",
  COMPLETED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  CANCELLED: "border-[#e2e8f0] bg-[#f1f5f9] text-[#475569]",
  EXPIRED: "border-[#e2e8f0] bg-[#f1f5f9] text-[#64748b]",
};

function formatTimestamp(isoDate: string | undefined): string | null {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(parsed);
  } catch {
    return isoDate;
  }
}

interface PatientAppointmentsSectionProps {
  title?: string;
  subtitle?: string;
  limit?: number;
  compact?: boolean;
  onViewAll?: () => void;
  onAppointmentMutated?: () => void;
}

export default function PatientAppointmentsSection({
  title = "My Appointments",
  subtitle = "Track consultation status, payment verification, and cancel eligible pending reservations.",
  limit = 10,
  compact = false,
  onViewAll,
  onAppointmentMutated,
}: PatientAppointmentsSectionProps) {
  const { fetchWithAuth } = useAuth();
  const [statusFilter, setStatusFilter] = useState<"" | AppointmentStatus>("");
  const [dateFilter, setDateFilter] = useState("");
  const [page, setPage] = useState(1);
  const [reloadCount, setReloadCount] = useState(0);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detailsMap, setDetailsMap] = useState<Record<string, DetailsState>>(
    {},
  );
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const requestKey = `${statusFilter}:${dateFilter}:${page}:${limit}:${reloadCount}`;
  const [loadState, setLoadState] = useState<AppointmentsLoadState | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const result = await fetchPatientAppointmentsRequest(
          fetchWithAuth,
          {
            page,
            limit,
            status: statusFilter || undefined,
            date: dateFilter || undefined,
          },
          controller.signal,
        );
        if (controller.signal.aborted) return;

        if (!result.ok) {
          setLoadState({
            key: requestKey,
            status: "error",
            message: result.message,
          });
          return;
        }

        setLoadState({
          key: requestKey,
          status: "success",
          appointments: result.data.appointments,
          total: result.data.pagination.total,
          totalPages: result.data.pagination.totalPages,
          hasNextPage: result.data.pagination.hasNextPage,
          hasPrevPage: result.data.pagination.hasPrevPage,
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setLoadState({
          key: requestKey,
          status: "error",
          message: "Could not load your appointments from the server.",
        });
      }
    }

    void load();

    return () => {
      controller.abort();
    };
  }, [dateFilter, fetchWithAuth, limit, page, requestKey, statusFilter]);

  useEffect(() => {
    if (!toast || toast.type !== "success") return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  async function handleToggleDetails(appointmentId: string) {
    if (expandedId === appointmentId) {
      setExpandedId(null);
      return;
    }

    setExpandedId(appointmentId);
    setDetailsMap((prev) => ({
      ...prev,
      [appointmentId]: { status: "loading" },
    }));

    const result = await fetchAppointmentByIdRequest(
      fetchWithAuth,
      appointmentId,
    );
    if (!result.ok) {
      setDetailsMap((prev) => ({
        ...prev,
        [appointmentId]: { status: "error", message: result.message },
      }));
      return;
    }

    setDetailsMap((prev) => ({
      ...prev,
      [appointmentId]: {
        status: "success",
        appointment: result.data.appointment,
      },
    }));
  }

  async function handleCancelAppointment(appointmentId: string) {
    if (cancellingId) return;
    setToast(null);
    setCancellingId(appointmentId);
    try {
      const result = await cancelPatientAppointmentRequest(
        fetchWithAuth,
        appointmentId,
      );
      if (!result.ok) {
        setToast({ type: "error", message: result.message });
        setConfirmCancelId(null);
        return;
      }

      setConfirmCancelId(null);
      setDetailsMap((prev) => ({
        ...prev,
        [appointmentId]: {
          status: "success",
          appointment: result.data.appointment,
        },
      }));
      setToast({
        type: "success",
        message: "Appointment cancelled and time slot released.",
      });
      setReloadCount((c) => c + 1);
      onAppointmentMutated?.();
    } finally {
      setCancellingId(null);
    }
  }

  const isLoading = !loadState || loadState.key !== requestKey;

  return (
    <section className="space-y-4 rounded-2xl border border-[#e3eaf6] bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-extrabold text-navy">{title}</h2>
          {!compact && (
            <p className="mt-0.5 text-[12.5px] text-slate-ink">{subtitle}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="cursor-pointer text-[12px] font-bold text-primary hover:underline"
            >
              View all
            </button>
          )}
          <button
            type="button"
            onClick={() => setReloadCount((c) => c + 1)}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#dce6f7] bg-white px-3 text-[12px] font-bold text-navy hover:bg-[#f4f7fc]"
          >
            <RefreshCw size={13} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {toast && (
        <div
          role={toast.type === "error" ? "alert" : "status"}
          className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-[12.5px] font-medium ${
            toast.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-[#fecaca] bg-[#fef2f2] text-red-700"
          }`}
        >
          <div className="flex items-start gap-2">
            {toast.type === "success" ? (
              <CheckCircle2
                size={16}
                className="mt-0.5 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                size={16}
                className="mt-0.5 shrink-0 text-red-600"
                aria-hidden="true"
              />
            )}
            <span>{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="shrink-0 rounded p-0.5 opacity-70 hover:opacity-100"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      {!compact && (
        <div className="flex flex-wrap items-end gap-3 rounded-xl border border-[#e8eef8] bg-[#f8faff] p-3.5">
          <div>
            <label
              htmlFor="patient-appt-status"
              className="mb-1 block text-[11px] font-bold text-navy"
            >
              Filter by status
            </label>
            <select
              id="patient-appt-status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as "" | AppointmentStatus);
                setPage(1);
              }}
              className="min-h-[36px] rounded-lg border border-[#d6e0f0] bg-white px-2.5 text-[12px] font-semibold text-navy outline-none focus:border-primary"
            >
              {STATUS_FILTER_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="patient-appt-date"
              className="mb-1 block text-[11px] font-bold text-navy"
            >
              Filter by date
            </label>
            <input
              id="patient-appt-date"
              type="date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[36px] rounded-lg border border-[#d6e0f0] bg-white px-2.5 text-[12px] text-navy outline-none focus:border-primary"
            />
          </div>
          {(statusFilter || dateFilter) && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter("");
                setDateFilter("");
                setPage(1);
              }}
              className="inline-flex min-h-[36px] items-center rounded-lg border border-[#d6e0f0] bg-white px-3 text-[12px] font-semibold text-navy hover:bg-[#f4f7fc]"
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {isLoading ? (
        <div aria-busy="true" className="space-y-3">
          <div className="h-24 animate-pulse rounded-xl bg-[#f2f6fc]" />
          <div className="h-24 animate-pulse rounded-xl bg-[#f2f6fc]" />
        </div>
      ) : loadState.status === "error" ? (
        <div className="rounded-xl border border-[#fecaca] bg-[#fef2f2] p-6 text-center">
          <AlertCircle size={24} className="mx-auto text-red-600" aria-hidden="true" />
          <p className="mt-2 text-[13px] font-semibold text-red-700">
            {loadState.message}
          </p>
          <button
            type="button"
            onClick={() => setReloadCount((c) => c + 1)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-1.5 text-[12px] font-bold text-red-700 hover:bg-red-50"
          >
            <RefreshCw size={12} aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : loadState.appointments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] px-5 py-10 text-center">
          <CalendarDays
            size={28}
            className="mx-auto text-[#7c94bd]"
            aria-hidden="true"
          />
          <p className="mt-3 text-[14px] font-bold text-navy">
            No appointments found
          </p>
          <p className="mx-auto mt-1 max-w-[340px] text-[12px] text-slate-ink">
            {statusFilter || dateFilter
              ? "Try adjusting or clearing your filters."
              : "Book a consultation with a verified specialist to see your appointments here."}
          </p>
          {!statusFilter && !dateFilter && (
            <Link
              href={routes.specialistSearch}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-[12px] font-bold text-white! hover:bg-blue-800"
            >
              <Search size={14} aria-hidden="true" />
              Browse Specialists
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {loadState.appointments.map((appt) => {
            const cancellable = isAppointmentCancellable(appt);
            const isExpanded = expandedId === appt.id;
            const detailState = detailsMap[appt.id];
            const isConfirming = confirmCancelId === appt.id;
            const expiryText = formatTimestamp(appt.reservationExpiresAt);

            return (
              <div
                key={appt.id}
                className="rounded-xl border border-[#e3eaf6] bg-white p-4 transition-colors hover:border-[#cfdcf2]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[14px] font-extrabold text-navy">
                        <Clock size={14} className="text-primary" aria-hidden="true" />
                        {formatSlotDateLabel(appt.date)} · {appt.startTime}–
                        {appt.endTime}
                      </span>
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${STATUS_BADGE_STYLES[appt.status]}`}
                      >
                        {appt.status}
                      </span>
                      <span className="inline-flex rounded-full border border-[#e3eaf6] bg-[#f8faff] px-2.5 py-0.5 text-[10.5px] font-bold text-slate-ink">
                        Payment: {appt.paymentStatus}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[#58698b]">
                      <span>{appt.timezone}</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#174ca7]">
                        {appt.consultationMode === "video" ? (
                          <Video size={12} aria-hidden="true" />
                        ) : (
                          <Building2 size={12} aria-hidden="true" />
                        )}
                        {formatConsultationModesLabel(
                          appt.consultationModes ?? [appt.consultationMode],
                        )}
                      </span>
                      <span className="font-bold text-navy">
                        {formatConsultationFee(appt.feeMinorUnits, appt.currency)}
                      </span>
                    </div>

                    {appt.status === "PENDING_PAYMENT" && expiryText && (
                      <p className="text-[11.5px] font-medium text-amber-800">
                        Reservation hold expires: {expiryText}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleDetails(appt.id)}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#d6e0f0] bg-white px-3 text-[11.5px] font-bold text-navy hover:bg-[#f4f7fc]"
                    >
                      Details
                      {isExpanded ? (
                        <ChevronUp size={13} aria-hidden="true" />
                      ) : (
                        <ChevronDown size={13} aria-hidden="true" />
                      )}
                    </button>

                    {cancellable &&
                      !isConfirming &&
                      appt.currency.toUpperCase() === "BDT" && (
                        <button
                          type="button"
                          disabled={payingId === appt.id}
                          onClick={() => {
                            if (payingId) return;
                            if (appt.currency.toUpperCase() !== "BDT") {
                              setToast({
                                type: "error",
                                message: `This appointment uses ${appt.currency} and cannot be paid with SSLCommerz. Please cancel it and rebook using a BDT slot.`,
                              });
                              return;
                            }
                            setPayingId(appt.id);
                            setToast(null);
                            void initiateSslcommerzPaymentRequest(
                              fetchWithAuth,
                              appt.id,
                            ).then((result) => {
                              if (!result.ok) {
                                setPayingId(null);
                                setToast({ type: "error", message: result.message });
                                return;
                              }
                              window.location.assign(result.data.gatewayUrl);
                            });
                          }}
                          className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg bg-primary px-3 text-[11.5px] font-bold text-white hover:bg-blue-800 disabled:cursor-wait disabled:opacity-70"
                        >
                          {payingId === appt.id && (
                            <Loader2
                              size={12}
                              className="animate-spin"
                              aria-hidden="true"
                            />
                          )}
                          {payingId === appt.id ? "Redirecting…" : "Pay Now"}
                        </button>
                      )}

                    {cancellable && !isConfirming && (
                      <button
                        type="button"
                        onClick={() => setConfirmCancelId(appt.id)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#fecaca] bg-[#fff5f5] px-3 text-[11.5px] font-bold text-red-700 hover:bg-red-100"
                      >
                        <Ban size={12} aria-hidden="true" />
                        Cancel
                      </button>
                    )}
                  </div>
                </div>

                {cancellable &&
                  !isConfirming &&
                  appt.currency.toUpperCase() !== "BDT" && (
                    <div
                      role="alert"
                      className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[12px] font-medium text-amber-900"
                    >
                      <AlertCircle
                        size={14}
                        className="mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        This appointment uses{" "}
                        <strong>{appt.currency.toUpperCase()}</strong> and cannot
                        be paid via SSLCommerz. Please cancel it and rebook using
                        a <strong>BDT</strong> slot.
                      </span>
                    </div>
                  )}

                {isConfirming && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[12px] text-red-800">
                    <span className="font-semibold">
                      Cancel this pending reservation and release the slot?
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={cancellingId === appt.id}
                        onClick={() => setConfirmCancelId(null)}
                        className="rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11.5px] font-bold text-navy hover:bg-slate-50"
                      >
                        Keep
                      </button>
                      <button
                        type="button"
                        disabled={cancellingId === appt.id}
                        onClick={() => void handleCancelAppointment(appt.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1 text-[11.5px] font-bold text-white hover:bg-red-700 disabled:opacity-60"
                      >
                        {cancellingId === appt.id && (
                          <Loader2
                            size={12}
                            className="animate-spin"
                            aria-hidden="true"
                          />
                        )}
                        Confirm Cancel
                      </button>
                    </div>
                  </div>
                )}

                {isExpanded && (
                  <div className="mt-3 rounded-xl border border-[#e8eef8] bg-[#f8faff] p-4 text-[12.5px]">
                    {!detailState || detailState.status === "loading" ? (
                      <div className="flex items-center gap-2 text-[#58698b]">
                        <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                        Loading authoritative appointment details…
                      </div>
                    ) : detailState.status === "error" ? (
                      <p className="font-medium text-red-700">
                        {detailState.message}
                      </p>
                    ) : (
                      <div className="space-y-3">
                        <dl className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <dt className="text-[11px] font-bold uppercase text-[#64748b]">
                              Patient
                            </dt>
                            <dd className="font-semibold text-navy">
                              {detailState.appointment.patientName}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[11px] font-bold uppercase text-[#64748b]">
                              Contact
                            </dt>
                            <dd className="text-slate-ink">
                              {detailState.appointment.patientEmail} ·{" "}
                              {detailState.appointment.patientPhone}
                            </dd>
                          </div>
                          <div className="sm:col-span-2">
                            <dt className="text-[11px] font-bold uppercase text-[#64748b]">
                              Reason for Visit
                            </dt>
                            <dd className="mt-0.5 text-slate-ink">
                              {detailState.appointment.reason}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[11px] font-bold uppercase text-[#64748b]">
                              Booked On
                            </dt>
                            <dd className="text-slate-ink">
                              {formatTimestamp(detailState.appointment.createdAt) ??
                                "—"}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[11px] font-bold uppercase text-[#64748b]">
                              Last Updated
                            </dt>
                            <dd className="text-slate-ink">
                              {formatTimestamp(detailState.appointment.updatedAt) ??
                                "—"}
                            </dd>
                          </div>
                        </dl>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2eaf6] pt-3">
                          <Link
                            href={doctorDetailsRoute(
                              detailState.appointment.operatorId,
                            )}
                            className="inline-flex items-center gap-1 text-[12px] font-bold text-primary hover:underline"
                          >
                            View Specialist Profile
                            <ExternalLink size={12} aria-hidden="true" />
                          </Link>
                          {detailState.appointment.status === "PENDING_PAYMENT" && (
                            <span className="text-[11.5px] font-medium text-amber-800">
                              Awaiting payment verification — no payment charged yet.
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {!compact && loadState.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[#eaf0fa] pt-3 text-[12px]">
              <span className="font-medium text-[#58698b]">
                Page {page} of {loadState.totalPages} ({loadState.total}{" "}
                appointments)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!loadState.hasPrevPage}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-[#d6e0f0] bg-white px-3 py-1.5 font-bold text-navy hover:bg-[#f4f7fc] disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!loadState.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-[#d6e0f0] bg-white px-3 py-1.5 font-bold text-navy hover:bg-[#f4f7fc] disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
