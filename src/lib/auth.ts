import { routes } from "./routes";

export type UserRole = "PATIENT" | "OPERATOR" | "ADMIN";

export type OperatorApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface UserDepartmentRef {
  id: string;
  name: string;
  slug: string;
}

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  profileImage?: string;
  role: UserRole;
  operatorApprovalStatus?: OperatorApprovalStatus;
  department?: UserDepartmentRef;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  error: {
    code: string;
    details?: string;
  };
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthSessionData {
  accessToken: string;
  user: SafeUser;
}

export interface MeResponseData {
  user: SafeUser;
}

export type AuthApiResult<T> =
  | { ok: true; message: string; data: T }
  | { ok: false; status: number; code?: string; message: string };

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL?.trim() ?? ""
).replace(/\/+$/, "");

/**
 * Validates an internal redirect target (such as ?next=...) to prevent open
 * redirects. Only same-origin relative paths starting with a single "/" are
 * accepted.
 */
export function resolveSafeNextPath(rawNext: string | null): string | null {
  if (!rawNext) {
    return null;
  }
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return null;
  }
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function getRoleHomeRoute(
  role: UserRole,
  _operatorApprovalStatus?: OperatorApprovalStatus,
): string {
  void _operatorApprovalStatus;
  if (role === "ADMIN") {
    return routes.adminDashboard;
  }

  if (role === "OPERATOR") {
    return routes.operatorDashboard;
  }

  return routes.patientDashboard;
}

export function getGoogleAuthErrorMessage(code: string | null): string | null {
  switch (code) {
    case "consent_cancelled":
      return "Google sign-in was cancelled before completion.";
    case "invalid_state":
      return "Your Google sign-in session expired or could not be verified. Please try again.";
    case "invalid_callback":
      return "Google did not return a valid sign-in response. Please try again.";
    case "unverified_email":
      return "Your Google email address must be verified before signing in.";
    case "account_inactive":
      return "Your CareSync account is inactive. Please contact support.";
    case "account_conflict":
      return "This email is already linked to a different Google account.";
    case "invalid_department":
      return "Please select an active medical department before continuing with Google.";
    case "not_configured":
      return "Google sign-in is not configured on the server yet.";
    case "oauth_failed":
      return "Unable to complete Google authentication. Please try again.";
    default:
      return null;
  }
}

export function buildGoogleAuthStartUrl(options: {
  mode: "login" | "register";
  role?: "PATIENT" | "OPERATOR";
  departmentId?: string;
}): string {
  const params = new URLSearchParams({ mode: options.mode });
  if (options.mode === "register" && options.role) {
    params.set("role", options.role);
    if (options.role === "OPERATOR" && options.departmentId?.trim()) {
      params.set("departmentId", options.departmentId.trim());
    }
  }
  return `${API_BASE_URL}/api/auth/google?${params.toString()}`;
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

function buildErrorMessage(status: number, fallback: string): string {
  if (status === 401) return "Invalid email or password.";
  if (status === 403) return "You do not have permission to access this resource.";
  if (status === 400) return "Please check the submitted details and try again.";
  if (status >= 500) return "A server error occurred. Please try again shortly.";
  return fallback;
}

export async function loginRequest(
  payload: LoginRequest,
): Promise<AuthApiResult<AuthSessionData>> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const body = await parseJsonSafe<
      ApiSuccessResponse<AuthSessionData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : buildErrorMessage(response.status, "Unable to sign in right now."),
      };
    }

    if (!body.data?.accessToken || !body.data?.user?.id) {
      return {
        ok: false,
        status: 502,
        message: "Received an incomplete login response from the server.",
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

export async function refreshSessionRequest(): Promise<
  AuthApiResult<AuthSessionData>
> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });

    const body = await parseJsonSafe<
      ApiSuccessResponse<AuthSessionData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : "Your session has expired. Please log in again.",
      };
    }

    if (!body.data?.accessToken || !body.data?.user?.id) {
      return {
        ok: false,
        status: 502,
        message: "Received an incomplete refresh response from the server.",
      };
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message: "Could not reach the CareSync server to restore your session.",
    };
  }
}

export async function logoutRequest(): Promise<AuthApiResult<null>> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/logout`, {
      method: "POST",
      credentials: "include",
    });

    const body = await parseJsonSafe<
      ApiSuccessResponse<null> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success) {
      return {
        ok: false,
        status: response.status,
        message:
          body && typeof body.message === "string"
            ? body.message
            : "Unable to complete logout on the server.",
      };
    }

    return { ok: true, message: body.message, data: null };
  } catch {
    return {
      ok: false,
      status: 0,
      message: "Could not reach the CareSync server while logging out.",
    };
  }
}

export async function fetchCurrentUserRequest(
  accessToken: string,
): Promise<AuthApiResult<MeResponseData>> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
      method: "GET",
      credentials: "include",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    const body = await parseJsonSafe<
      ApiSuccessResponse<MeResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.user?.id) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : "Unable to retrieve authenticated user.",
      };
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message: "Could not reach the CareSync server.",
    };
  }
}
