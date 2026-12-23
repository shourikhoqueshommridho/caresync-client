import type {
  ApiErrorResponse,
  ApiSuccessResponse,
  OperatorApprovalStatus,
  SafeUser,
} from "./auth";
import type { SupportedCurrency } from "./doctor-directory";

export interface OperatorListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: OperatorApprovalStatus;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface OperatorListResponseData {
  operators: SafeUser[];
  pagination: PaginationMeta;
}

export interface OperatorStatusUpdateResponseData {
  operator: SafeUser;
}

export type AdminApiResult<T> =
  | { ok: true; message: string; data: T }
  | { ok: false; status: number; code?: string; message: string };

export type AuthFetchFn = (path: string, init?: RequestInit) => Promise<Response>;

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

function getFallbackErrorMessage(status: number, actionLabel: string): string {
  if (status === 401) {
    return "Your session has expired. Please sign in again.";
  }
  if (status === 403) {
    return "You do not have administrator permission to perform this action.";
  }
  if (status === 404) {
    return "The requested operator account could not be found.";
  }
  if (status === 409) {
    return "This operator account is already in the requested status.";
  }
  if (status === 400) {
    return "The request was invalid. Please check your input and try again.";
  }
  if (status >= 500) {
    return "A server error occurred. Please try again shortly.";
  }
  return `Unable to ${actionLabel} right now.`;
}

function buildOperatorListQueryString(query: OperatorListQuery): string {
  const params = new URLSearchParams();

  if (query.page !== undefined) {
    params.set("page", String(query.page));
  }
  if (query.limit !== undefined) {
    params.set("limit", String(query.limit));
  }
  if (query.search !== undefined && query.search.trim().length > 0) {
    params.set("search", query.search.trim());
  }
  if (query.status !== undefined) {
    params.set("status", query.status);
  }

  const serialized = params.toString();
  return serialized.length > 0 ? `?${serialized}` : "";
}

export async function listOperatorsRequest(
  fetchWithAuth: AuthFetchFn,
  query: OperatorListQuery = {},
): Promise<AdminApiResult<OperatorListResponseData>> {
  try {
    const queryString = buildOperatorListQueryString(query);
    const response = await fetchWithAuth(`/api/admin/operators${queryString}`, {
      method: "GET",
    });

    const body = await parseJsonSafe<
      ApiSuccessResponse<OperatorListResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : getFallbackErrorMessage(response.status, "load operators"),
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
        "Could not reach the CareSync server. Please check that the backend is running and try again.",
    };
  }
}

async function updateOperatorStatusRequest(
  fetchWithAuth: AuthFetchFn,
  operatorId: string,
  action: "approve" | "reject",
): Promise<AdminApiResult<OperatorStatusUpdateResponseData>> {
  try {
    const encodedId = encodeURIComponent(operatorId);
    const response = await fetchWithAuth(
      `/api/admin/operators/${encodedId}/${action}`,
      {
        method: "PATCH",
      },
    );

    const body = await parseJsonSafe<
      ApiSuccessResponse<OperatorStatusUpdateResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.operator?.id) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : getFallbackErrorMessage(response.status, `${action} this operator`),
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

export async function approveOperatorRequest(
  fetchWithAuth: AuthFetchFn,
  operatorId: string,
): Promise<AdminApiResult<OperatorStatusUpdateResponseData>> {
  return updateOperatorStatusRequest(fetchWithAuth, operatorId, "approve");
}

export async function rejectOperatorRequest(
  fetchWithAuth: AuthFetchFn,
  operatorId: string,
): Promise<AdminApiResult<OperatorStatusUpdateResponseData>> {
  return updateOperatorStatusRequest(fetchWithAuth, operatorId, "reject");
}

export interface AdminDepartmentListQuery {
  page?: number;
  limit?: number;
  search?: string;
  includeInactive?: boolean;
}

export interface AdminDepartmentRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  iconUrl?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminDepartmentListResponseData {
  departments: AdminDepartmentRecord[];
  pagination: PaginationMeta;
}

export interface AdminDepartmentResponseData {
  department: AdminDepartmentRecord;
}

export interface CreateAdminDepartmentInput {
  name: string;
  slug?: string;
  description: string;
  iconUrl?: string;
}

export interface UpdateAdminDepartmentInput {
  name?: string;
  slug?: string;
  description?: string;
  iconUrl?: string;
  isActive?: boolean;
}

export async function listAdminDepartmentsRequest(
  fetchWithAuth: AuthFetchFn,
  query: AdminDepartmentListQuery = {},
): Promise<AdminApiResult<AdminDepartmentListResponseData>> {
  try {
    const params = new URLSearchParams();
    if (query.page !== undefined) params.set("page", String(query.page));
    if (query.limit !== undefined) params.set("limit", String(query.limit));
    if (query.search !== undefined && query.search.trim().length > 0) {
      params.set("search", query.search.trim());
    }
    if (query.includeInactive !== undefined) {
      params.set("includeInactive", String(query.includeInactive));
    }
    const qs = params.toString();
    const response = await fetchWithAuth(
      `/api/admin/departments${qs.length > 0 ? `?${qs}` : ""}`,
      { method: "GET" },
    );

    const body = await parseJsonSafe<
      ApiSuccessResponse<AdminDepartmentListResponseData> | ApiErrorResponse
    >(response);

    if (
      !response.ok ||
      !body ||
      !body.success ||
      !body.data ||
      !Array.isArray(body.data.departments)
    ) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : getFallbackErrorMessage(response.status, "load departments"),
      };
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message:
        "Could not reach the CareSync server. Please check that the backend is running and try again.",
    };
  }
}

export async function createAdminDepartmentRequest(
  fetchWithAuth: AuthFetchFn,
  input: CreateAdminDepartmentInput,
): Promise<AdminApiResult<AdminDepartmentResponseData>> {
  try {
    const response = await fetchWithAuth("/api/admin/departments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });

    const body = await parseJsonSafe<
      ApiSuccessResponse<AdminDepartmentResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.department?.id) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : getFallbackErrorMessage(response.status, "create department"),
      };
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message:
        "Could not reach the CareSync server. Please check your connection and try again.",
    };
  }
}

export async function updateAdminDepartmentRequest(
  fetchWithAuth: AuthFetchFn,
  id: string,
  input: UpdateAdminDepartmentInput,
): Promise<AdminApiResult<AdminDepartmentResponseData>> {
  try {
    const encodedId = encodeURIComponent(id);
    const response = await fetchWithAuth(`/api/admin/departments/${encodedId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });

    const body = await parseJsonSafe<
      ApiSuccessResponse<AdminDepartmentResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.department?.id) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : getFallbackErrorMessage(response.status, "update department"),
      };
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message:
        "Could not reach the CareSync server. Please check your connection and try again.",
    };
  }
}

export async function deactivateAdminDepartmentRequest(
  fetchWithAuth: AuthFetchFn,
  id: string,
): Promise<AdminApiResult<AdminDepartmentResponseData>> {
  try {
    const encodedId = encodeURIComponent(id);
    const response = await fetchWithAuth(`/api/admin/departments/${encodedId}`, {
      method: "DELETE",
    });

    const body = await parseJsonSafe<
      ApiSuccessResponse<AdminDepartmentResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.department?.id) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : getFallbackErrorMessage(response.status, "deactivate department"),
      };
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message:
        "Could not reach the CareSync server. Please check your connection and try again.",
    };
  }
}

/* -------------------------------------------------------------------------- */
/* Admin User Management API                                                  */
/* -------------------------------------------------------------------------- */

export interface AdminUserListQuery {
  page?: number;
  limit?: number;
  search?: string;
  role?: "PATIENT" | "OPERATOR" | "ADMIN";
  isActive?: boolean;
}

export interface AdminUserListResponseData {
  users: SafeUser[];
  pagination: PaginationMeta;
}

export interface AdminUserMutationResponseData {
  user: SafeUser;
}

export async function listAdminUsersRequest(
  fetchWithAuth: AuthFetchFn,
  query: AdminUserListQuery = {},
): Promise<AdminApiResult<AdminUserListResponseData>> {
  try {
    const params = new URLSearchParams();
    if (query.page !== undefined) params.set("page", String(query.page));
    if (query.limit !== undefined) params.set("limit", String(query.limit));
    if (query.search !== undefined && query.search.trim().length > 0) {
      params.set("search", query.search.trim());
    }
    if (query.role !== undefined) params.set("role", query.role);
    if (query.isActive !== undefined) params.set("isActive", String(query.isActive));

    const qs = params.toString();
    const response = await fetchWithAuth(
      `/api/admin/users${qs.length > 0 ? `?${qs}` : ""}`,
      { method: "GET" },
    );
    const body = await parseJsonSafe<
      ApiSuccessResponse<AdminUserListResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data || !Array.isArray(body.data.users)) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : getFallbackErrorMessage(response.status, "load users"),
      };
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message: "Could not reach the CareSync server. Please check your connection and try again.",
    };
  }
}

export async function updateAdminUserStatusRequest(
  fetchWithAuth: AuthFetchFn,
  userId: string,
  isActive: boolean,
): Promise<AdminApiResult<AdminUserMutationResponseData>> {
  try {
    const encodedId = encodeURIComponent(userId);
    const response = await fetchWithAuth(`/api/admin/users/${encodedId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive }),
    });
    const body = await parseJsonSafe<
      ApiSuccessResponse<AdminUserMutationResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.user?.id) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : getFallbackErrorMessage(response.status, "update user status"),
      };
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message: "Could not reach the CareSync server. Please check your connection and try again.",
    };
  }
}

export async function updateAdminUserRoleRequest(
  fetchWithAuth: AuthFetchFn,
  userId: string,
  role: "PATIENT" | "OPERATOR" | "ADMIN",
): Promise<AdminApiResult<AdminUserMutationResponseData>> {
  try {
    const encodedId = encodeURIComponent(userId);
    const response = await fetchWithAuth(`/api/admin/users/${encodedId}/role`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    const body = await parseJsonSafe<
      ApiSuccessResponse<AdminUserMutationResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.user?.id) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : getFallbackErrorMessage(response.status, "update user role"),
      };
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message: "Could not reach the CareSync server. Please check your connection and try again.",
    };
  }
}

/* -------------------------------------------------------------------------- */
/* Admin Platform Transactions Audit API                                      */
/* -------------------------------------------------------------------------- */

export type AdminPaymentStatus =
  | "INITIATED"
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "CANCELLED"
  | "REFUNDED";

export interface AdminPaymentListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: AdminPaymentStatus;
  currency?: SupportedCurrency;
}

export interface AdminPaymentRecord {
  id: string;
  appointmentId: string;
  patientId: string;
  patientName?: string;
  patientEmail?: string;
  operatorId?: string;
  amountMinorUnits: number;
  currency: SupportedCurrency;
  provider: string;
  providerReference?: string;
  status: AdminPaymentStatus;
  reconciliationStatus: "NONE" | "MANUAL_REFUND_REQUIRED";
  verifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminRevenueByCurrency {
  currency: SupportedCurrency;
  totalMinorUnits: number;
  transactionCount: number;
}

export interface AdminPaymentListResponseData {
  payments: AdminPaymentRecord[];
  pagination: PaginationMeta;
  revenueByCurrency: AdminRevenueByCurrency[];
  totalPaidTransactions: number;
}

export async function listAdminPaymentsRequest(
  fetchWithAuth: AuthFetchFn,
  query: AdminPaymentListQuery = {},
): Promise<AdminApiResult<AdminPaymentListResponseData>> {
  try {
    const params = new URLSearchParams();
    if (query.page !== undefined) params.set("page", String(query.page));
    if (query.limit !== undefined) params.set("limit", String(query.limit));
    if (query.search !== undefined && query.search.trim().length > 0) {
      params.set("search", query.search.trim());
    }
    if (query.status !== undefined) params.set("status", query.status);
    if (query.currency !== undefined) params.set("currency", query.currency);

    const qs = params.toString();
    const response = await fetchWithAuth(
      `/api/admin/payments${qs.length > 0 ? `?${qs}` : ""}`,
      { method: "GET" },
    );
    const body = await parseJsonSafe<
      ApiSuccessResponse<AdminPaymentListResponseData> | ApiErrorResponse
    >(response);

    if (
      !response.ok ||
      !body ||
      !body.success ||
      !body.data ||
      !Array.isArray(body.data.payments)
    ) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : getFallbackErrorMessage(response.status, "load transactions"),
      };
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message: "Could not reach the CareSync server. Please check your connection and try again.",
    };
  }
}
