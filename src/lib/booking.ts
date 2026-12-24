import {
  API_BASE_URL,
  type ApiErrorResponse,
  type ApiSuccessResponse,
} from "./auth";
import type { AuthFetchFn, PaginationMeta } from "./admin";
import { isValidObjectId, type SupportedCurrency } from "./doctor-directory";

export type ConsultationMode = "video" | "in-person";
export type SlotStatus = "AVAILABLE" | "RESERVED" | "BOOKED" | "BLOCKED";
export type AppointmentStatus =
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "EXPIRED";
export type PaymentStatus =
  | "UNPAID"
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "REFUNDED";

export interface SafeSlot {
  id: string;
  operatorId: string;
  date: string;
  startTime: string;
  endTime: string;
  timezone: string;
  startAt: string;
  endAt: string;
  consultationModes: ConsultationMode[];
  fee: number;
  feeMinorUnits: number;
  currency: SupportedCurrency;
  status: SlotStatus;
  reservationExpiresAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SlotListResponseData {
  slots: SafeSlot[];
  pagination: PaginationMeta;
}

export interface SafeAppointment {
  id: string;
  patientId: string;
  operatorId: string;
  slotId: string;
  consultationMode: ConsultationMode;
  consultationModes?: ConsultationMode[];
  date: string;
  startTime: string;
  endTime: string;
  timezone: string;
  startAt: string;
  endAt: string;
  patientName: string;
  patientEmail: string;
  patientPhone: string;
  reason: string;
  fee: number;
  feeMinorUnits: number;
  currency: SupportedCurrency;
  status: AppointmentStatus;
  paymentStatus: PaymentStatus;
  reservationExpiresAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentResponseData {
  appointment: SafeAppointment;
}

/**
 * Exact POST /api/appointments payload allowed by the backend validator.
 * Fee, currency, timezone, and duration are intentionally omitted —
 * the backend always derives them authoritatively from the selected modes and Slot record.
 */
export interface CreateAppointmentInput {
  operatorId: string;
  slotId: string;
  consultationMode: ConsultationMode;
  consultationModes?: ConsultationMode[];
  date: string;
  startTime: string;
  patientName: string;
  patientEmail: string;
  patientPhone: string;
  reason: string;
}

export type BookingApiResult<T> =
  | { ok: true; message: string; data: T }
  | { ok: false; status: number; code?: string; message: string };

export const CONSULTATION_MODE_FEE_MINOR_UNITS: Readonly<
  Record<ConsultationMode, number>
> = {
  video: 50_000,
  "in-person": 100_000,
};

const CANONICAL_MODE_ORDER: readonly ConsultationMode[] = ["video", "in-person"];

export function normalizeSelectedModes(
  modes: readonly ConsultationMode[],
): ConsultationMode[] {
  const unique = new Set(modes);
  return CANONICAL_MODE_ORDER.filter((mode) => unique.has(mode));
}

export function calculateConsultationFeeMinorUnits(
  modes: readonly ConsultationMode[],
): number | null {
  const normalized = normalizeSelectedModes(modes);
  if (normalized.length === 0) {
    return null;
  }
  return normalized.reduce(
    (sum, mode) => sum + CONSULTATION_MODE_FEE_MINOR_UNITS[mode],
    0,
  );
}

export function formatBdtAmount(minorUnits: number): string {
  const major = minorUnits / 100;
  return `BDT ${major.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(major) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDoctorMinimumFeeLabel(
  availableModes: readonly ConsultationMode[],
): string {
  const normalized = normalizeSelectedModes(availableModes);
  if (normalized.length === 0) {
    return "Fee not listed";
  }
  const hasVideo = normalized.includes("video");
  const hasInPerson = normalized.includes("in-person");
  if (hasVideo && hasInPerson) {
    return "From BDT 500";
  }
  if (hasVideo) {
    return "BDT 500";
  }
  return "BDT 1,000";
}

export function formatConsultationModeLabel(mode: ConsultationMode): string {
  return mode === "video" ? "Video Consultation" : "In-Person Visit";
}

export function formatConsultationModesLabel(
  modes: readonly ConsultationMode[],
): string {
  const normalized = normalizeSelectedModes(modes);
  if (normalized.length === 0) {
    return "—";
  }
  return normalized.map(formatConsultationModeLabel).join(" & ");
}

export function formatSlotDateLabel(date: string): string {
  const parts = date.split("-").map((part) => Number.parseInt(part, 10));
  const year = parts[0];
  const month = parts[1];
  const day = parts[2];

  if (
    year === undefined ||
    month === undefined ||
    day === undefined ||
    Number.isNaN(year) ||
    Number.isNaN(month) ||
    Number.isNaN(day)
  ) {
    return date;
  }

  const parsed = new Date(Date.UTC(year, month - 1, day));
  try {
    return new Intl.DateTimeFormat(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }).format(parsed);
  } catch {
    return date;
  }
}

export function isSlotBookable(slot: SafeSlot): boolean {
  if (slot.status !== "AVAILABLE") {
    return false;
  }

  const startMs = new Date(slot.startAt).getTime();
  return Number.isFinite(startMs) && startMs > Date.now();
}

export function groupSlotsByDate(
  slots: SafeSlot[],
): Array<{ date: string; slots: SafeSlot[] }> {
  const map = new Map<string, SafeSlot[]>();

  for (const slot of slots) {
    const existing = map.get(slot.date);
    if (existing) {
      existing.push(slot);
    } else {
      map.set(slot.date, [slot]);
    }
  }

  return Array.from(map.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, groupedSlots]) => ({
      date,
      slots: [...groupedSlots].sort((a, b) => a.startAt.localeCompare(b.startAt)),
    }));
}

async function parseJsonSafe<T>(response: Response): Promise<T | null> {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return null;
  }

  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

function getBookingErrorMessage(status: number, fallback: string): string {
  if (status === 401) {
    return "Your session has expired. Please sign in as a patient to continue.";
  }
  if (status === 403) {
    return "Only active patient accounts can book appointments.";
  }
  if (status === 404) {
    return "The selected doctor or time slot could not be found.";
  }
  if (status === 409) {
    return "This time slot is no longer available. Availability has been refreshed.";
  }
  if (status === 400) {
    return "Please review your booking details and try again.";
  }
  if (status >= 500) {
    return "A server error occurred. Please try again shortly.";
  }
  return fallback;
}

/**
 * Fetches publicly available future slots for an approved operator.
 * Never calls operator-only slot endpoints.
 */
export async function fetchAvailableSlotsRequest(
  operatorId: string,
  options?: { date?: string; page?: number; limit?: number },
  signal?: AbortSignal,
): Promise<BookingApiResult<SlotListResponseData>> {
  const trimmedId = operatorId.trim();
  if (!isValidObjectId(trimmedId)) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_OPERATOR_ID",
      message: "Invalid doctor ID format.",
    };
  }

  const params = new URLSearchParams({
    operatorId: trimmedId,
    page: String(options?.page ?? 1),
    limit: String(options?.limit ?? 100),
  });
  if (options?.date) {
    params.set("date", options.date);
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/slots?${params.toString()}`, {
      method: "GET",
      signal,
    });

    const body = await parseJsonSafe<
      ApiSuccessResponse<SlotListResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : getBookingErrorMessage(response.status, "Unable to load available time slots."),
      };
    }

    return {
      ok: true,
      message: body.message,
      data: body.data,
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }

    return {
      ok: false,
      status: 0,
      message:
        "Could not reach the CareSync server. Please check that the backend is running and try again.",
    };
  }
}

/**
 * Creates a PENDING_PAYMENT / UNPAID appointment reservation via POST /api/appointments.
 * Requires an authenticated PATIENT session (handled by fetchWithAuth).
 */
export async function createAppointmentRequest(
  fetchWithAuth: AuthFetchFn,
  input: CreateAppointmentInput,
): Promise<BookingApiResult<AppointmentResponseData>> {
  try {
    const requestedModes = normalizeSelectedModes(
      input.consultationModes && input.consultationModes.length > 0
        ? input.consultationModes
        : [input.consultationMode],
    );
    const primaryMode = requestedModes[0] ?? input.consultationMode;
    const response = await fetchWithAuth("/api/appointments", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        operatorId: input.operatorId,
        slotId: input.slotId,
        consultationMode: primaryMode,
        consultationModes: requestedModes,
        date: input.date,
        startTime: input.startTime,
        patientName: input.patientName,
        patientEmail: input.patientEmail,
        patientPhone: input.patientPhone,
        reason: input.reason,
      }),
    });

    const body = await parseJsonSafe<
      ApiSuccessResponse<AppointmentResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.appointment) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : getBookingErrorMessage(response.status, "Unable to reserve this appointment."),
      };
    }

    return {
      ok: true,
      message: body.message,
      data: body.data,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      message:
        "Could not reach the CareSync server. Please check your connection and try again.",
    };
  }
}
