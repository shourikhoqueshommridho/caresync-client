import type { ApiErrorResponse, ApiSuccessResponse } from "./auth";
import type { AuthFetchFn, PaginationMeta } from "./admin";
import type {
  AppointmentStatus,
  ConsultationMode,
  SafeAppointment,
  SafeSlot,
  SlotListResponseData,
  SlotStatus,
} from "./booking";
import { isValidObjectId, type SupportedCurrency } from "./doctor-directory";

export type OperatorApiResult<T> =
  | { ok: true; message: string; data: T }
  | { ok: false; status: number; code?: string; message: string };

export interface SlotResponseData {
  slot: SafeSlot;
}

export interface AppointmentListResponseData {
  appointments: SafeAppointment[];
  pagination: PaginationMeta;
}

export interface AppointmentResponseData {
  appointment: SafeAppointment;
}

export interface OperatorSlotListQuery {
  page?: number;
  limit?: number;
  date?: string;
  status?: SlotStatus;
}

export interface CreateSlotPayload {
  date: string;
  startTime: string;
  endTime: string;
  timezone: string;
  consultationModes: ConsultationMode[];
  fee: number;
  currency: SupportedCurrency;
}

export interface UpdateSlotPayload {
  startTime?: string;
  endTime?: string;
  timezone?: string;
  fee?: number;
  consultationModes?: ConsultationMode[];
  status?: "AVAILABLE" | "BLOCKED";
}

export interface OperatorAppointmentListQuery {
  page?: number;
  limit?: number;
  date?: string;
  status?: AppointmentStatus;
}

export type TransitionableAppointmentStatus = "IN_PROGRESS" | "COMPLETED";

export interface RevenueByCurrency {
  currency: SupportedCurrency;
  totalMinorUnits: number;
  transactionCount: number;
}

export interface MonthlyAppointmentVolume {
  month: string;
  count: number;
}

export interface OperatorAnalyticsData {
  operatorId: string;
  range: { from?: string; to?: string };
  revenueByCurrency: RevenueByCurrency[];
  monthlyAppointments: MonthlyAppointmentVolume[];
  ratings: {
    averageRating: number | null;
    reviewCount: number;
  };
  summary: {
    totalAppointments: number;
    totalPaidTransactions: number;
    totalApprovedReviews: number;
  };
}

export interface OperatorAnalyticsQuery {
  from?: string;
  to?: string;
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

function fallbackMessage(status: number, action: string): string {
  if (status === 401) {
    return "Your session has expired. Please sign in again.";
  }
  if (status === 403) {
    return "Only approved operator accounts can perform this action.";
  }
  if (status === 404) {
    return `The requested resource could not be found while attempting to ${action}.`;
  }
  if (status === 409) {
    return `Conflict encountered while attempting to ${action}. Please refresh and try again.`;
  }
  if (status === 400) {
    return "Please check the entered values and try again.";
  }
  if (status >= 500) {
    return `A server error occurred while attempting to ${action}.`;
  }
  return `Unable to ${action} right now.`;
}

function handleErrorResult<T>(
  response: Response,
  body: ApiErrorResponse | ApiSuccessResponse<T> | null,
  action: string,
): OperatorApiResult<T> {
  return {
    ok: false,
    status: response.status,
    code: body && !body.success ? body.error?.code : undefined,
    message:
      body && typeof body.message === "string"
        ? body.message
        : fallbackMessage(response.status, action),
  };
}

export async function fetchOperatorSlotsRequest(
  fetchWithAuth: AuthFetchFn,
  query: OperatorSlotListQuery = {},
  signal?: AbortSignal,
): Promise<OperatorApiResult<SlotListResponseData>> {
  const params = new URLSearchParams();
  params.set("page", String(query.page ?? 1));
  params.set("limit", String(query.limit ?? 50));
  if (query.date) params.set("date", query.date);
  if (query.status) params.set("status", query.status);

  try {
    const response = await fetchWithAuth(
      `/api/slots/operator?${params.toString()}`,
      { method: "GET", signal },
    );
    const body = await parseJsonSafe<
      ApiSuccessResponse<SlotListResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data) {
      return handleErrorResult(response, body, "load operator slots");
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

export async function createOperatorSlotRequest(
  fetchWithAuth: AuthFetchFn,
  payload: CreateSlotPayload,
): Promise<OperatorApiResult<SlotResponseData>> {
  try {
    const response = await fetchWithAuth("/api/slots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await parseJsonSafe<
      ApiSuccessResponse<SlotResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.slot) {
      return handleErrorResult(response, body, "create slot");
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message: "Could not reach the CareSync server while creating the slot.",
    };
  }
}

export async function updateOperatorSlotRequest(
  fetchWithAuth: AuthFetchFn,
  slotId: string,
  payload: UpdateSlotPayload,
): Promise<OperatorApiResult<SlotResponseData>> {
  if (!isValidObjectId(slotId)) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_SLOT_ID",
      message: "Invalid slot ID format.",
    };
  }

  try {
    const response = await fetchWithAuth(
      `/api/slots/${encodeURIComponent(slotId)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );
    const body = await parseJsonSafe<
      ApiSuccessResponse<SlotResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.slot) {
      return handleErrorResult(response, body, "update slot");
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message: "Could not reach the CareSync server while updating the slot.",
    };
  }
}

/**
 * Calls DELETE /api/slots/:id which safely deactivates (status = BLOCKED)
 * an eligible slot without hard-deleting records.
 */
export async function deactivateOperatorSlotRequest(
  fetchWithAuth: AuthFetchFn,
  slotId: string,
): Promise<OperatorApiResult<SlotResponseData>> {
  if (!isValidObjectId(slotId)) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_SLOT_ID",
      message: "Invalid slot ID format.",
    };
  }

  try {
    const response = await fetchWithAuth(
      `/api/slots/${encodeURIComponent(slotId)}`,
      { method: "DELETE" },
    );
    const body = await parseJsonSafe<
      ApiSuccessResponse<SlotResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.slot) {
      return handleErrorResult(response, body, "deactivate slot");
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message: "Could not reach the CareSync server while deactivating the slot.",
    };
  }
}

export async function fetchOperatorAppointmentsRequest(
  fetchWithAuth: AuthFetchFn,
  query: OperatorAppointmentListQuery = {},
  signal?: AbortSignal,
): Promise<OperatorApiResult<AppointmentListResponseData>> {
  const params = new URLSearchParams();
  params.set("page", String(query.page ?? 1));
  params.set("limit", String(query.limit ?? 20));
  if (query.date) params.set("date", query.date);
  if (query.status) params.set("status", query.status);

  try {
    const response = await fetchWithAuth(
      `/api/appointments/operator?${params.toString()}`,
      { method: "GET", signal },
    );
    const body = await parseJsonSafe<
      ApiSuccessResponse<AppointmentListResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data) {
      return handleErrorResult(response, body, "load operator appointments");
    }

    return { ok: true, message: body.message, data: body.data };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    return {
      ok: false,
      status: 0,
      message: "Could not reach the CareSync server to load appointments.",
    };
  }
}

export async function transitionAppointmentStatusRequest(
  fetchWithAuth: AuthFetchFn,
  appointmentId: string,
  status: TransitionableAppointmentStatus,
): Promise<OperatorApiResult<AppointmentResponseData>> {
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
      `/api/appointments/${encodeURIComponent(appointmentId)}/status`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      },
    );
    const body = await parseJsonSafe<
      ApiSuccessResponse<AppointmentResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.appointment) {
      return handleErrorResult(response, body, "update appointment status");
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message: "Could not reach the CareSync server while updating status.",
    };
  }
}

export async function fetchOperatorAnalyticsRequest(
  fetchWithAuth: AuthFetchFn,
  query: OperatorAnalyticsQuery = {},
  signal?: AbortSignal,
): Promise<OperatorApiResult<OperatorAnalyticsData>> {
  const params = new URLSearchParams();
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  const qs = params.toString();

  try {
    const response = await fetchWithAuth(
      `/api/analytics/operator${qs ? `?${qs}` : ""}`,
      { method: "GET", signal },
    );
    const body = await parseJsonSafe<
      ApiSuccessResponse<OperatorAnalyticsData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data) {
      return handleErrorResult(response, body, "load operator analytics");
    }

    return { ok: true, message: body.message, data: body.data };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    return {
      ok: false,
      status: 0,
      message: "Could not reach the CareSync server to load analytics.",
    };
  }
}
