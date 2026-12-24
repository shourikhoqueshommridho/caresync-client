"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Loader2,
  Pill,
  RefreshCw,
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
  fetchOperatorAppointmentsRequest,
  transitionAppointmentStatusRequest,
  type TransitionableAppointmentStatus,
} from "@/lib/operator";
import OperatorClinicalModal, {
  type ClinicalModalMode,
} from "./OperatorClinicalModal";

type AppointmentsLoadState =
  | {
      key: string;
      status: "success";
      appointments: SafeAppointment[];
      total: number;
      totalPages: number;
    }
  | { key: string; status: "error"; message: string };

const APPOINTMENT_STATUS_OPTIONS: ReadonlyArray<{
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

const STATUS_STYLES: Readonly<Record<AppointmentStatus, string>> = {
  PENDING_PAYMENT: "border-amber-200 bg-amber-50 text-amber-800",
  CONFIRMED: "border-[#cfe0ff] bg-[#eef4ff] text-[#174ca7]",
  IN_PROGRESS: "border-teal-200 bg-teal-50 text-teal-800",
  COMPLETED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  CANCELLED: "border-[#e2e8f0] bg-[#f1f5f9] text-[#475569]",
  EXPIRED: "border-[#e2e8f0] bg-[#f1f5f9] text-[#64748b]",
};

interface OperatorAppointmentsSectionProps {
  title?: string;
  limit?: number;
  hideFilters?: boolean;
}

export default function OperatorAppointmentsSection({
  title = "Appointments & Patient Queue",
  limit = 20,
  hideFilters = false,
}: OperatorAppointmentsSectionProps) {
  const { fetchWithAuth } = useAuth();
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | AppointmentStatus>("");
  const [page, setPage] = useState(1);
  const [reloadCount, setReloadCount] = useState(0);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [activeClinicalModal, setActiveClinicalModal] = useState<{
    appointment: SafeAppointment;
    mode: ClinicalModalMode;
  } | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const requestKey = `${dateFilter}:${statusFilter}:${page}:${limit}:${reloadCount}`;
  const [loadState, setLoadState] = useState<AppointmentsLoadState | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const result = await fetchOperatorAppointmentsRequest(
          fetchWithAuth,
          {
            page,
            limit,
            date: dateFilter || undefined,
            status: statusFilter || undefined,
          },
          controller.signal,
        );
        if (controller.signal.aborted) {
          return;
        }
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
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setLoadState({
          key: requestKey,
          status: "error",
          message: "Could not load appointments from the server.",
        });
      }
    }

    void load();

    return () => {
      controller.abort();
    };
  }, [dateFilter, fetchWithAuth, limit, page, requestKey, statusFilter]);

  async function handleTransition(
    appointmentId: string,
    nextStatus: TransitionableAppointmentStatus,
  ) {
    if (updatingId) return;
    setFeedback(null);
    setUpdatingId(appointmentId);
    try {
      const result = await transitionAppointmentStatusRequest(
        fetchWithAuth,
        appointmentId,
        nextStatus,
      );
      if (!result.ok) {
        setFeedback({ type: "error", message: result.message });
        return;
      }
      setFeedback({ type: "success", message: result.message });
      setReloadCount((c) => c + 1);
    } finally {
      setUpdatingId(null);
    }
  }

  const isLoading = !loadState || loadState.key !== requestKey;

  return (
    <section className="space-y-4 rounded-2xl border border-[#e3eaf6] bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-extrabold text-navy">{title}</h2>
          <p className="mt-0.5 text-[12.5px] text-slate-ink">
            Only paid confirmed appointments can start (`IN_PROGRESS`), and
            in-progress visits can advance to `COMPLETED`.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setReloadCount((c) => c + 1)}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#dce6f7] bg-white px-3 text-[12px] font-bold text-navy hover:bg-[#f4f7fc]"
        >
          <RefreshCw size={13} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-[12.5px] font-medium ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-[#fecaca] bg-[#fef2f2] text-red-700"
          }`}
        >
          {feedback.type === "success" ? (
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
          <span>{feedback.message}</span>
        </div>
      )}

      {!hideFilters && (
        <div className="flex flex-wrap items-end gap-3 rounded-xl border border-[#e8eef8] bg-[#f8faff] p-3.5">
          <div>
            <label
              htmlFor="appt-date-filter"
              className="mb-1 block text-[11px] font-bold text-navy"
            >
              Filter by date
            </label>
            <input
              id="appt-date-filter"
              type="date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[36px] rounded-lg border border-[#d6e0f0] bg-white px-2.5 text-[12px] text-navy outline-none focus:border-primary"
            />
          </div>
          <div>
            <label
              htmlFor="appt-status-filter"
              className="mb-1 block text-[11px] font-bold text-navy"
            >
              Filter by status
            </label>
            <select
              id="appt-status-filter"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as "" | AppointmentStatus);
                setPage(1);
              }}
              className="min-h-[36px] rounded-lg border border-[#d6e0f0] bg-white px-2.5 text-[12px] font-semibold text-navy outline-none focus:border-primary"
            >
              {APPOINTMENT_STATUS_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          {(dateFilter || statusFilter) && (
            <button
              type="button"
              onClick={() => {
                setDateFilter("");
                setStatusFilter("");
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
          <ClipboardList
            size={28}
            className="mx-auto text-[#7c94bd]"
            aria-hidden="true"
          />
          <p className="mt-3 text-[14px] font-bold text-navy">
            No appointments found
          </p>
          <p className="mt-1 text-[12px] text-slate-ink">
            {dateFilter || statusFilter
              ? "Try adjusting your filters to view more appointments."
              : "Patient bookings assigned to your schedule will appear here."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {loadState.appointments.map((appt) => {
            const canStart =
              appt.status === "CONFIRMED" && appt.paymentStatus === "PAID";
            const canComplete = appt.status === "IN_PROGRESS";
            const canManageClinical =
              appt.status === "IN_PROGRESS" || appt.status === "COMPLETED";

            return (
              <div
                key={appt.id}
                className="rounded-xl border border-[#e3eaf6] bg-white p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-extrabold text-navy">
                        {appt.patientName}
                      </span>
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${STATUS_STYLES[appt.status]}`}
                      >
                        {appt.status}
                      </span>
                      <span className="inline-flex rounded-full border border-[#e3eaf6] bg-[#f8faff] px-2.5 py-0.5 text-[10.5px] font-bold text-slate-ink">
                        Payment: {appt.paymentStatus}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[#58698b]">
                      <span className="inline-flex items-center gap-1 font-semibold text-navy">
                        <Clock size={12} className="text-primary" aria-hidden="true" />
                        {formatSlotDateLabel(appt.date)} · {appt.startTime}–
                        {appt.endTime} ({appt.timezone})
                      </span>
                      <span>
                        {formatConsultationModesLabel(
                          appt.consultationModes ?? [appt.consultationMode],
                        )}
                      </span>
                      <span className="font-bold text-navy">
                        {formatConsultationFee(appt.feeMinorUnits, appt.currency)}
                      </span>
                    </div>

                    <p className="text-[12px] text-slate-ink">
                      <span className="font-semibold">Contact:</span>{" "}
                      {appt.patientEmail} · {appt.patientPhone}
                    </p>
                    <p className="text-[12px] text-[#58698b]">
                      <span className="font-semibold text-navy">Reason:</span>{" "}
                      {appt.reason}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {canStart && (
                      <button
                        type="button"
                        disabled={updatingId === appt.id}
                        onClick={() =>
                          void handleTransition(appt.id, "IN_PROGRESS")
                        }
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 text-[12px] font-bold text-white hover:bg-teal-700 disabled:opacity-60"
                      >
                        {updatingId === appt.id && (
                          <Loader2
                            size={13}
                            className="animate-spin"
                            aria-hidden="true"
                          />
                        )}
                        Start Consultation
                      </button>
                    )}

                    {canComplete && (
                      <button
                        type="button"
                        disabled={updatingId === appt.id}
                        onClick={() =>
                          void handleTransition(appt.id, "COMPLETED")
                        }
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-[12px] font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {updatingId === appt.id && (
                          <Loader2
                            size={13}
                            className="animate-spin"
                            aria-hidden="true"
                          />
                        )}
                        Mark Completed
                      </button>
                    )}

                    {canManageClinical && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveClinicalModal({
                              appointment: appt,
                              mode: "prescription",
                            })
                          }
                          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#cfe0ff] bg-[#eef4ff] px-3 text-[12px] font-bold text-[#174ca7] hover:bg-[#dce8ff]"
                        >
                          <Pill size={13} aria-hidden="true" />
                          Prescription
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveClinicalModal({
                              appointment: appt,
                              mode: "notes",
                            })
                          }
                          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 text-[12px] font-bold text-teal-800 hover:bg-teal-100"
                        >
                          <FileText size={13} aria-hidden="true" />
                          Notes &amp; PDF
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {!hideFilters && loadState.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[#eaf0fa] pt-3 text-[12px]">
              <span className="font-medium text-[#58698b]">
                Page {page} of {loadState.totalPages} ({loadState.total}{" "}
                appointments)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-[#d6e0f0] bg-white px-3 py-1.5 font-bold text-navy hover:bg-[#f4f7fc] disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= loadState.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(loadState.totalPages, p + 1))
                  }
                  className="rounded-lg border border-[#d6e0f0] bg-white px-3 py-1.5 font-bold text-navy hover:bg-[#f4f7fc] disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {activeClinicalModal && (
        <OperatorClinicalModal
          appointment={activeClinicalModal.appointment}
          initialMode={activeClinicalModal.mode}
          onClose={() => setActiveClinicalModal(null)}
        />
      )}
    </section>
  );
}
