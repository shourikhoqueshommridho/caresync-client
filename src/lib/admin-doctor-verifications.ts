import type {
  ApiErrorResponse,
  ApiSuccessResponse,
} from "./auth";
import type { AuthFetchFn, PaginationMeta } from "./admin";
import type {
  ProfileVerificationStatus,
  ProfessionalProfileData,
  PublicProfessionalProfile,
} from "./doctor-profile";
import { isValidObjectId } from "./doctor-directory";

export interface AdminVerificationListQuery {
  page?: number;
  limit?: number;
  status?: ProfileVerificationStatus;
  search?: string;
}

export interface AdminVerificationSummary {
  operatorId: string;
  name: string;
  email: string;
  operatorApprovalStatus: string;
  verificationStatus: ProfileVerificationStatus;
  designation?: string;
  bmdcRegistrationNumber?: string;
  hasSupportingDocument: boolean;
  submittedAt?: string;
  reviewedAt?: string;
  approvedAt?: string;
  hasApprovedPublicProfile: boolean;
  updatedAt: string;
}

export interface AdminVerificationListResponseData {
  verifications: AdminVerificationSummary[];
  pagination: PaginationMeta;
}

export interface AdminVerificationDetailResponseData {
  operator: {
    id: string;
    name: string;
    email: string;
    operatorApprovalStatus: string;
    isActive: boolean;
  };
  verificationStatus: ProfileVerificationStatus;
  draft: ProfessionalProfileData;
  submittedSnapshot?: ProfessionalProfileData;
  approvedPublicProfile?: PublicProfessionalProfile;
  rejectionReason?: string;
  adminNotes?: string;
  submittedAt?: string;
  reviewedAt?: string;
  approvedAt?: string;
  reviewedBy?: string;
  hasApprovedPublicProfile: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminApproveVerificationInput {
  adminNotes?: string;
}

export interface AdminRejectVerificationInput {
  reason: string;
  adminNotes?: string;
}

export type AdminVerificationApiResult<T> =
  | { ok: true; message: string; data: T }
  | { ok: false; status: number; code?: string; message: string };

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
  if (status === 400) return "Please check the submitted details and try again.";
  if (status === 401) return "Your session has expired. Please sign in again.";
  if (status === 403) {
    return "You do not have administrator permission to perform this action.";
  }
  if (status === 404) {
    return `The requested resource could not be found while attempting to ${action}.`;
  }
  if (status === 409) {
    return "This verification submission is no longer in PENDING state. Refresh the queue and try again.";
  }
  if (status === 429) {
    return "Too many requests. Please wait a few minutes before trying again.";
  }
  if (status >= 500) {
    return `A server error occurred while attempting to ${action}.`;
  }
  return `Unable to ${action} right now.`;
}

function handleErrorResult<T>(
  response: Response,
  body: ApiSuccessResponse<T> | ApiErrorResponse | null,
  action: string,
): AdminVerificationApiResult<T> {
  const details =
    body && !body.success && typeof body.error?.details === "string"
      ? body.error.details.trim()
      : "";
  const baseMessage =
    body && typeof body.message === "string" && body.message.trim().length > 0
      ? body.message.trim()
      : getFallbackErrorMessage(response.status, action);
  const message =
    details.length > 0 && !baseMessage.includes(details)
      ? `${baseMessage} ${details}`
      : baseMessage;

  return {
    ok: false,
    status: response.status,
    code: body && !body.success ? body.error?.code : undefined,
    message,
  };
}

function buildListQueryString(query: AdminVerificationListQuery): string {
  const params = new URLSearchParams();
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));
  if (query.status !== undefined) params.set("status", query.status);
  if (query.search !== undefined && query.search.trim().length > 0) {
    params.set("search", query.search.trim());
  }
  const serialized = params.toString();
  return serialized.length > 0 ? `?${serialized}` : "";
}

function invalidIdResult<T>(): AdminVerificationApiResult<T> {
  return {
    ok: false,
    status: 400,
    code: "INVALID_OPERATOR_ID",
    message: "Invalid operator ID format.",
  };
}

export async function listDoctorVerificationsRequest(
  fetchWithAuth: AuthFetchFn,
  query: AdminVerificationListQuery = {},
  signal?: AbortSignal,
): Promise<AdminVerificationApiResult<AdminVerificationListResponseData>> {
  try {
    const response = await fetchWithAuth(
      `/api/admin/doctor-verifications${buildListQueryString(query)}`,
      { method: "GET", signal },
    );
    const body = await parseJsonSafe<
      ApiSuccessResponse<AdminVerificationListResponseData> | ApiErrorResponse
    >(response);

    if (
      !response.ok ||
      !body ||
      !body.success ||
      !body.data ||
      !Array.isArray(body.data.verifications)
    ) {
      return handleErrorResult(response, body, "load doctor verifications");
    }

    return { ok: true, message: body.message, data: body.data };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    return {
      ok: false,
      status: 0,
      message:
        "Could not reach the CareSync server to load doctor verifications.",
    };
  }
}

export async function getDoctorVerificationDetailRequest(
  fetchWithAuth: AuthFetchFn,
  operatorId: string,
  signal?: AbortSignal,
): Promise<AdminVerificationApiResult<AdminVerificationDetailResponseData>> {
  const trimmed = operatorId.trim();
  if (!isValidObjectId(trimmed)) return invalidIdResult();

  try {
    const response = await fetchWithAuth(
      `/api/admin/doctor-verifications/${encodeURIComponent(trimmed)}`,
      { method: "GET", signal },
    );
    const body = await parseJsonSafe<
      ApiSuccessResponse<AdminVerificationDetailResponseData> | ApiErrorResponse
    >(response);

    if (
      !response.ok ||
      !body ||
      !body.success ||
      !body.data ||
      !body.data.operator?.id
    ) {
      return handleErrorResult(response, body, "load verification detail");
    }

    return { ok: true, message: body.message, data: body.data };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    return {
      ok: false,
      status: 0,
      message:
        "Could not reach the CareSync server to load the verification detail.",
    };
  }
}

export async function approveDoctorVerificationRequest(
  fetchWithAuth: AuthFetchFn,
  operatorId: string,
  input: AdminApproveVerificationInput = {},
): Promise<AdminVerificationApiResult<AdminVerificationDetailResponseData>> {
  const trimmed = operatorId.trim();
  if (!isValidObjectId(trimmed)) return invalidIdResult();

  const payload: AdminApproveVerificationInput = {};
  if (input.adminNotes !== undefined && input.adminNotes.trim().length > 0) {
    if (input.adminNotes.trim().length > 1000) {
      return {
        ok: false,
        status: 400,
        code: "VALIDATION_ERROR",
        message: "Admin notes must be at most 1,000 characters.",
      };
    }
    payload.adminNotes = input.adminNotes.trim();
  }

  try {
    const response = await fetchWithAuth(
      `/api/admin/doctor-verifications/${encodeURIComponent(trimmed)}/approve`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );
    const body = await parseJsonSafe<
      ApiSuccessResponse<AdminVerificationDetailResponseData> | ApiErrorResponse
    >(response);

    if (
      !response.ok ||
      !body ||
      !body.success ||
      !body.data ||
      !body.data.operator?.id
    ) {
      return handleErrorResult(response, body, "approve this professional profile");
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message:
        "Could not reach the CareSync server while approving this professional profile.",
    };
  }
}

export async function rejectDoctorVerificationRequest(
  fetchWithAuth: AuthFetchFn,
  operatorId: string,
  input: AdminRejectVerificationInput,
): Promise<AdminVerificationApiResult<AdminVerificationDetailResponseData>> {
  const trimmed = operatorId.trim();
  if (!isValidObjectId(trimmed)) return invalidIdResult();

  const reason = input.reason.trim();
  if (reason.length < 5) {
    return {
      ok: false,
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Rejection reason must be at least 5 characters.",
    };
  }
  if (reason.length > 1000) {
    return {
      ok: false,
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Rejection reason must be at most 1,000 characters.",
    };
  }

  const payload: AdminRejectVerificationInput = { reason };
  if (input.adminNotes !== undefined && input.adminNotes.trim().length > 0) {
    if (input.adminNotes.trim().length > 1000) {
      return {
        ok: false,
        status: 400,
        code: "VALIDATION_ERROR",
        message: "Admin notes must be at most 1,000 characters.",
      };
    }
    payload.adminNotes = input.adminNotes.trim();
  }

  try {
    const response = await fetchWithAuth(
      `/api/admin/doctor-verifications/${encodeURIComponent(trimmed)}/reject`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );
    const body = await parseJsonSafe<
      ApiSuccessResponse<AdminVerificationDetailResponseData> | ApiErrorResponse
    >(response);

    if (
      !response.ok ||
      !body ||
      !body.success ||
      !body.data ||
      !body.data.operator?.id
    ) {
      return handleErrorResult(response, body, "reject this professional profile");
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message:
        "Could not reach the CareSync server while rejecting this professional profile.",
    };
  }
}
