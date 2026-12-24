import type { AuthFetchFn, PaginationMeta } from "@/lib/admin";
import type { ApiErrorResponse, ApiSuccessResponse } from "@/lib/auth";
import type { BookingApiResult } from "@/lib/booking";

export interface PrescriptionMedicine {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
}

export interface CreatePrescriptionPayload {
  diagnosis: string;
  medicines: PrescriptionMedicine[];
  additionalAdvice?: string;
}

export interface SafePrescription {
  id: string;
  appointmentId: string;
  patientId: string;
  operatorId: string;
  diagnosis: string;
  medicines: PrescriptionMedicine[];
  additionalAdvice?: string;
  prescribedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface PrescriptionDetailData {
  prescription: SafePrescription;
  patient: {
    name: string;
  };
  doctor: {
    name: string;
    designation?: string;
  };
  appointment: {
    id: string;
    date: string;
    startTime: string;
    endTime: string;
    timezone: string;
    consultationMode: string;
    status: string;
  };
}

export interface PrescriptionListResponseData {
  prescriptions: PrescriptionDetailData[];
  pagination: PaginationMeta;
}

export interface CreateConsultationNotePayload {
  chiefComplaint: string;
  symptoms: string;
  clinicalObservations: string;
  diagnosis: string;
  treatmentPlan: string;
  followUpInstructions: string;
  additionalNotes?: string;
}

export interface SafeConsultationNote {
  id: string;
  appointmentId: string;
  patientId: string;
  operatorId: string;
  chiefComplaint: string;
  symptoms: string;
  clinicalObservations: string;
  diagnosis: string;
  treatmentPlan: string;
  followUpInstructions: string;
  additionalNotes?: string;
  consultationDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConsultationNoteDetailData {
  note: SafeConsultationNote;
  patient: {
    name: string;
  };
  doctor: {
    name: string;
    designation?: string;
  };
  appointment: {
    id: string;
    date: string;
    startTime: string;
    endTime: string;
    timezone: string;
    consultationMode: string;
    status: string;
  };
}

export interface ConsultationNotePdfData extends ConsultationNoteDetailData {
  documentNumber: string;
  generatedAt: string;
}

export interface ConsultationNoteListResponseData {
  notes: ConsultationNoteDetailData[];
  pagination: PaginationMeta;
}

async function parseJsonSafe<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function createPrescriptionRequest(
  fetchWithAuth: AuthFetchFn,
  appointmentId: string,
  payload: CreatePrescriptionPayload,
): Promise<BookingApiResult<PrescriptionDetailData>> {
  try {
    const response = await fetchWithAuth(
      `/api/prescriptions/appointment/${encodeURIComponent(appointmentId)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );
    const body = await parseJsonSafe<
      ApiSuccessResponse<PrescriptionDetailData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : "Unable to create digital prescription.",
      };
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message: "Could not reach the CareSync server to save the prescription.",
    };
  }
}

export async function fetchOperatorPrescriptionsRequest(
  fetchWithAuth: AuthFetchFn,
  options: { appointmentId?: string; page?: number; limit?: number } = {},
  signal?: AbortSignal,
): Promise<BookingApiResult<PrescriptionListResponseData>> {
  const params = new URLSearchParams();
  if (options.appointmentId) params.set("appointmentId", options.appointmentId);
  if (options.page) params.set("page", String(options.page));
  if (options.limit) params.set("limit", String(options.limit));

  const query = params.toString();
  const path = query ? `/api/prescriptions/operator?${query}` : "/api/prescriptions/operator";

  try {
    const response = await fetchWithAuth(path, { method: "GET", signal });
    const body = await parseJsonSafe<
      ApiSuccessResponse<PrescriptionListResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : "Unable to load prescriptions.",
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
      message: "Could not reach the CareSync server to load prescriptions.",
    };
  }
}

export async function createConsultationNoteRequest(
  fetchWithAuth: AuthFetchFn,
  appointmentId: string,
  payload: CreateConsultationNotePayload,
): Promise<BookingApiResult<ConsultationNoteDetailData>> {
  try {
    const response = await fetchWithAuth(
      `/api/consultation-notes/appointment/${encodeURIComponent(appointmentId)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );
    const body = await parseJsonSafe<
      ApiSuccessResponse<ConsultationNoteDetailData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : "Unable to save consultation notes.",
      };
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message: "Could not reach the CareSync server to save consultation notes.",
    };
  }
}

export async function fetchOperatorConsultationNotesRequest(
  fetchWithAuth: AuthFetchFn,
  options: { appointmentId?: string; page?: number; limit?: number } = {},
  signal?: AbortSignal,
): Promise<BookingApiResult<ConsultationNoteListResponseData>> {
  const params = new URLSearchParams();
  if (options.appointmentId) params.set("appointmentId", options.appointmentId);
  if (options.page) params.set("page", String(options.page));
  if (options.limit) params.set("limit", String(options.limit));

  const query = params.toString();
  const path = query
    ? `/api/consultation-notes/operator?${query}`
    : "/api/consultation-notes/operator";

  try {
    const response = await fetchWithAuth(path, { method: "GET", signal });
    const body = await parseJsonSafe<
      ApiSuccessResponse<ConsultationNoteListResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : "Unable to load consultation notes.",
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
      message: "Could not reach the CareSync server to load consultation notes.",
    };
  }
}

export async function fetchConsultationNoteByAppointmentRequest(
  fetchWithAuth: AuthFetchFn,
  appointmentId: string,
  signal?: AbortSignal,
): Promise<BookingApiResult<{ note: ConsultationNoteDetailData | null }>> {
  try {
    const response = await fetchWithAuth(
      `/api/consultation-notes/appointment/${encodeURIComponent(appointmentId)}`,
      { method: "GET", signal },
    );
    const body = await parseJsonSafe<
      ApiSuccessResponse<{ note: ConsultationNoteDetailData | null }> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : "Unable to load consultation note.",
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
      message: "Could not reach the CareSync server to load consultation note.",
    };
  }
}

export async function fetchConsultationNotePdfDataRequest(
  fetchWithAuth: AuthFetchFn,
  noteId: string,
  signal?: AbortSignal,
): Promise<BookingApiResult<ConsultationNotePdfData>> {
  try {
    const response = await fetchWithAuth(
      `/api/consultation-notes/${encodeURIComponent(noteId)}/pdf-data`,
      { method: "GET", signal },
    );
    const body = await parseJsonSafe<
      ApiSuccessResponse<ConsultationNotePdfData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : "Unable to retrieve consultation notes PDF data.",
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
      message: "Could not reach the CareSync server to download consultation notes.",
    };
  }
}
