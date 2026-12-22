"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Ban,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Video,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  formatConsultationModeLabel,
  formatSlotDateLabel,
  type ConsultationMode,
  type SafeSlot,
  type SlotStatus,
} from "@/lib/booking";
import {
  formatConsultationFee,
  SUPPORTED_CURRENCIES,
  type SupportedCurrency,
} from "@/lib/doctor-directory";
import {
  createOperatorSlotRequest,
  deactivateOperatorSlotRequest,
  fetchOperatorSlotsRequest,
  updateOperatorSlotRequest,
} from "@/lib/operator";

type SlotsLoadState =
  | {
      key: string;
      status: "success";
      slots: SafeSlot[];
      total: number;
      totalPages: number;
    }
  | { key: string; status: "error"; message: string };

const SLOT_STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: "" | SlotStatus;
  label: string;
}> = [
  { value: "", label: "All statuses" },
  { value: "AVAILABLE", label: "Available" },
  { value: "RESERVED", label: "Reserved" },
  { value: "BOOKED", label: "Booked" },
  { value: "BLOCKED", label: "Blocked / Inactive" },
];

const STATUS_BADGE_STYLES: Readonly<Record<SlotStatus, string>> = {
  AVAILABLE: "border-emerald-200 bg-emerald-50 text-emerald-700",
  RESERVED: "border-amber-200 bg-amber-50 text-amber-800",
  BOOKED: "border-[#cfe0ff] bg-[#eef4ff] text-[#174ca7]",
  BLOCKED: "border-[#e2e8f0] bg-[#f1f5f9] text-[#475569]",
};

function getDefaultTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Dhaka";
  } catch {
    return "Asia/Dhaka";
  }
}

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

interface SlotEditFormProps {
  slot: SafeSlot;
  onCancel: () => void;
  onSaved: (message: string) => void;
}

function SlotEditForm({ slot, onCancel, onSaved }: SlotEditFormProps) {
  const { fetchWithAuth } = useAuth();
  const [startTime, setStartTime] = useState(slot.startTime);
  const [endTime, setEndTime] = useState(slot.endTime);
  const [timezone, setTimezone] = useState(slot.timezone);
  const [feeInput, setFeeInput] = useState(String(slot.fee));
  const [modes, setModes] = useState<ConsultationMode[]>([
    ...slot.consultationModes,
  ]);
  const [status, setStatus] = useState<"AVAILABLE" | "BLOCKED">(
    slot.status === "BLOCKED" ? "BLOCKED" : "AVAILABLE",
  );
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function toggleMode(mode: ConsultationMode) {
    setModes((prev) =>
      prev.includes(mode) ? prev.filter((item) => item !== mode) : [...prev, mode],
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setError(null);

    if (endTime <= startTime) {
      setError("End time must be later than start time.");
      return;
    }
    if (modes.length === 0) {
      setError("Select at least one consultation mode.");
      return;
    }
    const parsedFee = Number(feeInput);
    if (!Number.isFinite(parsedFee) || parsedFee < 0) {
      setError("Fee must be a non-negative number.");
      return;
    }

    setIsSaving(true);
    try {
      const timeChanged =
        startTime !== slot.startTime ||
        endTime !== slot.endTime ||
        timezone.trim() !== slot.timezone;

      // Backend requires startTime, endTime, and timezone together if time changes.
      const result = await updateOperatorSlotRequest(fetchWithAuth, slot.id, {
        ...(timeChanged
          ? { startTime, endTime, timezone: timezone.trim() }
          : {}),
        fee: parsedFee,
        consultationModes: modes,
        status,
      });

      if (!result.ok) {
        setError(result.message);
        return;
      }

      onSaved(result.message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 space-y-3 rounded-xl border border-[#cfe0ff] bg-[#f8faff] p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12.5px] font-extrabold text-navy">
          Edit Slot · {formatSlotDateLabel(slot.date)} ({slot.currency})
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#58698b] hover:bg-white hover:text-navy"
        >
          <X size={13} aria-hidden="true" />
          Cancel
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-[11px] font-bold text-navy">
            Start Time
          </label>
          <input
            type="time"
            required
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="min-h-[38px] w-full rounded-lg border border-[#d6e0f0] bg-white px-2.5 text-[12px] text-navy outline-none focus:border-primary"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-bold text-navy">
            End Time
          </label>
          <input
            type="time"
            required
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="min-h-[38px] w-full rounded-lg border border-[#d6e0f0] bg-white px-2.5 text-[12px] text-navy outline-none focus:border-primary"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-bold text-navy">
            Timezone (IANA)
          </label>
          <input
            type="text"
            required
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="min-h-[38px] w-full rounded-lg border border-[#d6e0f0] bg-white px-2.5 text-[12px] text-navy outline-none focus:border-primary"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-bold text-navy">
            Fee ({slot.currency})
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            required
            value={feeInput}
            onChange={(e) => setFeeInput(e.target.value)}
            className="min-h-[38px] w-full rounded-lg border border-[#d6e0f0] bg-white px-2.5 text-[12px] text-navy outline-none focus:border-primary"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {(["video", "in-person"] as const).map((mode) => (
            <label
              key={mode}
              className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-semibold text-navy"
            >
              <input
                type="checkbox"
                checked={modes.includes(mode)}
                onChange={() => toggleMode(mode)}
                className="h-4 w-4 rounded border-[#cbd5e1] text-primary"
              />
              {formatConsultationModeLabel(mode)}
            </label>
          ))}
        </div>

        <select
          value={status}
          onChange={(e) =>
            setStatus(e.target.value === "BLOCKED" ? "BLOCKED" : "AVAILABLE")
          }
          aria-label="Slot status"
          className="min-h-[36px] rounded-lg border border-[#d6e0f0] bg-white px-2.5 text-[12px] font-semibold text-navy outline-none focus:border-primary"
        >
          <option value="AVAILABLE">AVAILABLE</option>
          <option value="BLOCKED">BLOCKED</option>
        </select>
      </div>

      {error && (
        <p role="alert" className="text-[12px] font-semibold text-red-600">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-[36px] items-center rounded-lg border border-[#d6e0f0] bg-white px-3.5 text-[12px] font-semibold text-navy hover:bg-[#f4f7fc]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-primary px-4 text-[12px] font-bold text-white hover:bg-blue-800 disabled:opacity-60"
        >
          {isSaving && (
            <Loader2 size={13} className="animate-spin" aria-hidden="true" />
          )}
          Save Changes
        </button>
      </div>
    </form>
  );
}

export default function OperatorSlotsSection() {
  const { fetchWithAuth } = useAuth();

  // Filter / pagination state
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | SlotStatus>("");
  const [page, setPage] = useState(1);
  const [reloadCount, setReloadCount] = useState(0);

  // Create form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [date, setDate] = useState(() => getTodayDateString());
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("10:30");
  const [timezone, setTimezone] = useState(() => getDefaultTimezone());
  const [modes, setModes] = useState<ConsultationMode[]>(["video"]);
  const [feeInput, setFeeInput] = useState("50");
  const [currency, setCurrency] = useState<SupportedCurrency>("USD");
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Inline feedback & row action state
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [confirmDeactivateId, setConfirmDeactivateId] = useState<string | null>(
    null,
  );
  const [mutatingSlotId, setMutatingSlotId] = useState<string | null>(null);

  const requestKey = `${dateFilter}:${statusFilter}:${page}:${reloadCount}`;
  const [loadState, setLoadState] = useState<SlotsLoadState | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const result = await fetchOperatorSlotsRequest(
          fetchWithAuth,
          {
            page,
            limit: 20,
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
          slots: result.data.slots,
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
          message: "Could not load your slots from the server.",
        });
      }
    }

    void load();

    return () => {
      controller.abort();
    };
  }, [dateFilter, fetchWithAuth, page, requestKey, statusFilter]);

  function toggleCreateMode(mode: ConsultationMode) {
    setModes((prev) =>
      prev.includes(mode) ? prev.filter((item) => item !== mode) : [...prev, mode],
    );
  }

  async function handleCreateSlot(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isCreating) return;
    setCreateError(null);
    setFeedback(null);

    if (!date) {
      setCreateError("Please choose a date.");
      return;
    }
    if (endTime <= startTime) {
      setCreateError("End time must be later than start time.");
      return;
    }
    if (!timezone.trim()) {
      setCreateError("Timezone is required (e.g., Asia/Dhaka or UTC).");
      return;
    }
    if (modes.length === 0) {
      setCreateError("Select at least one consultation mode.");
      return;
    }
    const parsedFee = Number(feeInput);
    if (!Number.isFinite(parsedFee) || parsedFee < 0) {
      setCreateError("Fee must be a non-negative number.");
      return;
    }

    setIsCreating(true);
    try {
      const result = await createOperatorSlotRequest(fetchWithAuth, {
        date,
        startTime,
        endTime,
        timezone: timezone.trim(),
        consultationModes: modes,
        fee: parsedFee,
        currency,
      });

      if (!result.ok) {
        setCreateError(result.message);
        return;
      }

      setFeedback({ type: "success", message: result.message });
      setShowCreateForm(false);
      setPage(1);
      setReloadCount((c) => c + 1);
    } finally {
      setIsCreating(false);
    }
  }

  async function handleDeactivateSlot(slotId: string) {
    if (mutatingSlotId) return;
    setFeedback(null);
    setMutatingSlotId(slotId);
    try {
      const result = await deactivateOperatorSlotRequest(fetchWithAuth, slotId);
      if (!result.ok) {
        setFeedback({ type: "error", message: result.message });
        return;
      }
      setConfirmDeactivateId(null);
      setFeedback({ type: "success", message: result.message });
      setReloadCount((c) => c + 1);
    } finally {
      setMutatingSlotId(null);
    }
  }

  const isLoading = !loadState || loadState.key !== requestKey;

  return (
    <section className="space-y-5 rounded-2xl border border-[#e3eaf6] bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-extrabold text-navy">
            Schedule &amp; Available Slots
          </h2>
          <p className="mt-0.5 text-[12.5px] text-slate-ink">
            Create, edit, and safely deactivate your consultation slots.
            Reserved or booked slots cannot be modified.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setReloadCount((c) => c + 1)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#dce6f7] bg-white px-3 text-[12px] font-bold text-navy transition-colors hover:bg-[#f4f7fc]"
          >
            <RefreshCw size={13} aria-hidden="true" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setCreateError(null);
              setShowCreateForm((prev) => !prev);
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-600 px-4 text-[12px] font-bold text-white shadow-sm transition-colors hover:bg-teal-700"
          >
            {showCreateForm ? (
              <>
                <X size={14} aria-hidden="true" />
                Close Form
              </>
            ) : (
              <>
                <Plus size={14} aria-hidden="true" />
                Create Slot
              </>
            )}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-[12.5px] font-medium ${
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

      {/* Create slot form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateSlot}
          className="space-y-4 rounded-2xl border border-[#cfe0ff] bg-[#f8faff] p-5"
        >
          <h3 className="text-[14px] font-extrabold text-navy">
            Create New Consultation Slot
          </h3>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label
                htmlFor="slot-date"
                className="mb-1 block text-[11.5px] font-bold text-navy"
              >
                Date
              </label>
              <input
                id="slot-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-[#d6e0f0] bg-white px-3 text-[12.5px] text-navy outline-none focus:border-primary"
              />
            </div>

            <div>
              <label
                htmlFor="slot-start"
                className="mb-1 block text-[11.5px] font-bold text-navy"
              >
                Start Time (24h)
              </label>
              <input
                id="slot-start"
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-[#d6e0f0] bg-white px-3 text-[12.5px] text-navy outline-none focus:border-primary"
              />
            </div>

            <div>
              <label
                htmlFor="slot-end"
                className="mb-1 block text-[11.5px] font-bold text-navy"
              >
                End Time (24h)
              </label>
              <input
                id="slot-end"
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-[#d6e0f0] bg-white px-3 text-[12.5px] text-navy outline-none focus:border-primary"
              />
            </div>

            <div>
              <label
                htmlFor="slot-timezone"
                className="mb-1 block text-[11.5px] font-bold text-navy"
              >
                Timezone (IANA)
              </label>
              <input
                id="slot-timezone"
                type="text"
                required
                placeholder="e.g. Asia/Dhaka"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-[#d6e0f0] bg-white px-3 text-[12.5px] text-navy outline-none focus:border-primary"
              />
            </div>

            <div>
              <label
                htmlFor="slot-fee"
                className="mb-1 block text-[11.5px] font-bold text-navy"
              >
                Consultation Fee
              </label>
              <input
                id="slot-fee"
                type="number"
                min="0"
                step="0.01"
                required
                value={feeInput}
                onChange={(e) => setFeeInput(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-[#d6e0f0] bg-white px-3 text-[12.5px] text-navy outline-none focus:border-primary"
              />
            </div>

            <div>
              <label
                htmlFor="slot-currency"
                className="mb-1 block text-[11.5px] font-bold text-navy"
              >
                Currency
              </label>
              <select
                id="slot-currency"
                value={currency}
                onChange={(e) =>
                  setCurrency(e.target.value as SupportedCurrency)
                }
                className="min-h-[40px] w-full rounded-xl border border-[#d6e0f0] bg-white px-3 text-[12.5px] font-semibold text-navy outline-none focus:border-primary"
              >
                {SUPPORTED_CURRENCIES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <fieldset>
            <legend className="mb-1.5 text-[11.5px] font-bold text-navy">
              Consultation Modes
            </legend>
            <div className="flex flex-wrap gap-4">
              {(["video", "in-person"] as const).map((mode) => (
                <label
                  key={mode}
                  className="inline-flex cursor-pointer items-center gap-2 text-[12.5px] font-semibold text-navy"
                >
                  <input
                    type="checkbox"
                    checked={modes.includes(mode)}
                    onChange={() => toggleCreateMode(mode)}
                    className="h-4 w-4 rounded border-[#cbd5e1] text-primary"
                  />
                  {formatConsultationModeLabel(mode)}
                </label>
              ))}
            </div>
          </fieldset>

          {createError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#fecaca] bg-[#fef2f2] p-3 text-[12px] font-semibold text-red-700"
            >
              <AlertCircle
                size={15}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span>{createError}</span>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="inline-flex min-h-[40px] items-center rounded-xl border border-[#d6e0f0] bg-white px-4 text-[12.5px] font-semibold text-navy hover:bg-[#f4f7fc]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-primary px-5 text-[12.5px] font-bold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {isCreating && (
                <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              )}
              Publish Slot
            </button>
          </div>
        </form>
      )}

      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-[#e8eef8] bg-[#f8faff] p-3.5">
        <div>
          <label
            htmlFor="filter-slot-date"
            className="mb-1 block text-[11px] font-bold text-navy"
          >
            Filter by date
          </label>
          <input
            id="filter-slot-date"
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
            htmlFor="filter-slot-status"
            className="mb-1 block text-[11px] font-bold text-navy"
          >
            Filter by status
          </label>
          <select
            id="filter-slot-status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "" | SlotStatus);
              setPage(1);
            }}
            className="min-h-[36px] rounded-lg border border-[#d6e0f0] bg-white px-2.5 text-[12px] font-semibold text-navy outline-none focus:border-primary"
          >
            {SLOT_STATUS_FILTER_OPTIONS.map((opt) => (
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

      {/* Slots list */}
      {isLoading ? (
        <div aria-busy="true" className="space-y-3">
          <div className="h-20 animate-pulse rounded-xl bg-[#f2f6fc]" />
          <div className="h-20 animate-pulse rounded-xl bg-[#f2f6fc]" />
          <div className="h-20 animate-pulse rounded-xl bg-[#f2f6fc]" />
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
      ) : loadState.slots.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] px-5 py-12 text-center">
          <CalendarClock
            size={30}
            className="mx-auto text-[#7c94bd]"
            aria-hidden="true"
          />
          <p className="mt-3 text-[14px] font-bold text-navy">
            No slots found
          </p>
          <p className="mt-1 text-[12px] text-slate-ink">
            {dateFilter || statusFilter
              ? "Try clearing your filters or create a new slot."
              : "Click Create Slot above to publish your first available consultation time."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {loadState.slots.map((slot) => {
            const isMutable =
              slot.status === "AVAILABLE" || slot.status === "BLOCKED";
            const isEditing = editingSlotId === slot.id;
            const isConfirmingDeactivate = confirmDeactivateId === slot.id;

            return (
              <div
                key={slot.id}
                className="rounded-xl border border-[#e3eaf6] bg-white p-4 transition-colors hover:border-[#cfdcf2]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-extrabold text-navy">
                        {formatSlotDateLabel(slot.date)}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#f2f6fc] px-2 py-0.5 text-[12px] font-bold text-slate-ink">
                        <Clock size={12} className="text-primary" aria-hidden="true" />
                        {slot.startTime}–{slot.endTime}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${STATUS_BADGE_STYLES[slot.status]}`}
                      >
                        {slot.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[#58698b]">
                      <span>{slot.timezone}</span>
                      <span className="font-bold text-navy">
                        {formatConsultationFee(slot.feeMinorUnits, slot.currency)}
                      </span>
                      <span className="inline-flex flex-wrap items-center gap-1.5">
                        {slot.consultationModes.map((mode) => (
                          <span
                            key={mode}
                            className="inline-flex items-center gap-1 rounded-full bg-[#f4f8ff] px-2 py-0.5 text-[11px] font-semibold text-[#174ca7]"
                          >
                            {mode === "video" ? (
                              <Video size={11} aria-hidden="true" />
                            ) : (
                              <Building2 size={11} aria-hidden="true" />
                            )}
                            {formatConsultationModeLabel(mode)}
                          </span>
                        ))}
                      </span>
                    </div>
                  </div>

                  {isMutable && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeactivateId(null);
                          setEditingSlotId(isEditing ? null : slot.id);
                        }}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#d6e0f0] bg-white px-3 text-[11.5px] font-bold text-navy hover:bg-[#f4f7fc]"
                      >
                        <Pencil size={12} aria-hidden="true" />
                        Edit
                      </button>

                      {slot.status === "AVAILABLE" && !isConfirmingDeactivate && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSlotId(null);
                            setConfirmDeactivateId(slot.id);
                          }}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#fecaca] bg-[#fff5f5] px-3 text-[11.5px] font-bold text-red-700 hover:bg-red-100"
                        >
                          <Ban size={12} aria-hidden="true" />
                          Deactivate
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {isConfirmingDeactivate && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[12px] text-red-800">
                    <span className="font-semibold">
                      Mark this slot as BLOCKED so patients cannot book it?
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeactivateId(null)}
                        className="rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11.5px] font-bold text-navy hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={mutatingSlotId === slot.id}
                        onClick={() => void handleDeactivateSlot(slot.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1 text-[11.5px] font-bold text-white hover:bg-red-700 disabled:opacity-60"
                      >
                        {mutatingSlotId === slot.id && (
                          <Loader2
                            size={12}
                            className="animate-spin"
                            aria-hidden="true"
                          />
                        )}
                        Confirm Deactivate
                      </button>
                    </div>
                  </div>
                )}

                {isEditing && (
                  <SlotEditForm
                    slot={slot}
                    onCancel={() => setEditingSlotId(null)}
                    onSaved={(msg) => {
                      setEditingSlotId(null);
                      setFeedback({ type: "success", message: msg });
                      setReloadCount((c) => c + 1);
                    }}
                  />
                )}
              </div>
            );
          })}

          {loadState.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[#eaf0fa] pt-3 text-[12px]">
              <span className="font-medium text-[#58698b]">
                Showing page {page} of {loadState.totalPages} ({loadState.total}{" "}
                slots)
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
    </section>
  );
}
