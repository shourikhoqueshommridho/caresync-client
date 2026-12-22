import type { ApiErrorResponse, ApiSuccessResponse } from "./auth";
import type { AuthFetchFn, PaginationMeta } from "./admin";
import type {
  AppointmentStatus,
  BookingApiResult,
  SafeAppointment,
} from "./booking";
import { isValidObjectId } from "./doctor-directory";

export interface PatientAppointmentListResponseData {
  appointments: SafeAppointment[];
  pagination: PaginationMeta;
}

export interface PatientAppointmentResponseData {
  appointment: SafeAppointment;
}

export interface PatientAppointmentListQuery {
  page?: number;
  limit?: number;
  status?: AppointmentStatus;
  date?: string;
}

const CANCELLABLE_PAYMENT_STATUSES = new Set(["UNPAID", "FAILED"]);

/**
 * Matches backend cancelPatientAppointment rules: only PENDING_PAYMENT
 * appointments in UNPAID or FAILED payment state may be cancelled here.
 */
export function isAppointmentCancellable(appointment: SafeAppointment): boolean {
  return (
    appointment.status === "PENDING_PAYMENT" &&
    CANCELLABLE_PAYMENT_STATUSES.has(appointment.paymentStatus)
  );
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

function getFallbackErrorMessage(status: number, action: string): string {
  if (status === 401) {
    return "Your session has expired. Please sign in again.";
  }
  if (status === 403) {
    return `You do not have permission to ${action}.`;
  }
  if (status === 404) {
    return "The requested appointment could not be found.";
  }
  if (status === 409) {
    return "This appointment cannot be cancelled in its current state.";
  }
  if (status >= 500) {
    return `A server error occurred while trying to ${action}.`;
  }
  return `Unable to ${action} right now.`;
}

/**
 * Fetches paginated appointments owned by the authenticated patient.
 * patientId is never sent by the browser; the backend derives it from the JWT.
 */
export async function fetchPatientAppointmentsRequest(
  fetchWithAuth: AuthFetchFn,
  query: PatientAppointmentListQuery = {},
  signal?: AbortSignal,
): Promise<BookingApiResult<PatientAppointmentListResponseData>> {
  const params = new URLSearchParams();
  params.set("page", String(query.page ?? 1));
  params.set("limit", String(query.limit ?? 10));
  if (query.status) params.set("status", query.status);
  if (query.date) params.set("date", query.date);

  try {
    const response = await fetchWithAuth(
      `/api/appointments/my?${params.toString()}`,
      { method: "GET", signal },
    );
    const body = await parseJsonSafe<
      ApiSuccessResponse<PatientAppointmentListResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : getFallbackErrorMessage(response.status, "load your appointments"),
      };
    }

    return { ok: true, message: body.message, data: body.data };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    return {
      ok: false,
      status: 0,
      message: "Could not reach the CareSync server. Please check your connection.",
    };
  }
}

export async function fetchAppointmentByIdRequest(
  fetchWithAuth: AuthFetchFn,
  appointmentId: string,
  signal?: AbortSignal,
): Promise<BookingApiResult<PatientAppointmentResponseData>> {
  if (!isValidObjectId(appointmentId)) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_APPOINTMENT_ID",
      message: "Invalid appointment ID format.",
    };
  }

  try {
    const response = await fetchWithAuth(
      `/api/appointments/${encodeURIComponent(appointmentId)}`,
      { method: "GET", signal },
    );
    const body = await parseJsonSafe<
      ApiSuccessResponse<PatientAppointmentResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.appointment) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : getFallbackErrorMessage(response.status, "view this appointment"),
      };
    }

    return { ok: true, message: body.message, data: body.data };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    return {
      ok: false,
      status: 0,
      message: "Could not reach the CareSync server to load appointment details.",
    };
  }
}

export async function cancelPatientAppointmentRequest(
  fetchWithAuth: AuthFetchFn,
  appointmentId: string,
): Promise<BookingApiResult<PatientAppointmentResponseData>> {
  if (!isValidObjectId(appointmentId)) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_APPOINTMENT_ID",
      message: "Invalid appointment ID format.",
    };
  }

  try {
    const response = await fetchWithAuth(
      `/api/appointments/${encodeURIComponent(appointmentId)}/cancel`,
      { method: "PATCH" },
    );
    const body = await parseJsonSafe<
      ApiSuccessResponse<PatientAppointmentResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.appointment) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : getFallbackErrorMessage(response.status, "cancel this appointment"),
      };
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message: "Could not reach the CareSync server while cancelling.",
    };
  }
}
