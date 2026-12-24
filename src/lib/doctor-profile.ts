import type {
  ApiErrorResponse,
  ApiSuccessResponse,
} from "./auth";
import type { AuthFetchFn } from "./admin";
import type { ConsultationMode } from "./booking";
import type { SupportedCurrency } from "./doctor-directory";

export const PROFILE_VERIFICATION_STATUSES = [
  "NOT_SUBMITTED",
  "PENDING",
  "APPROVED",
  "REJECTED",
] as const;

export type ProfileVerificationStatus =
  (typeof PROFILE_VERIFICATION_STATUSES)[number];

export interface EducationEntry {
  degrees: string;
  institution: string;
  passingYear: number;
}

export interface CertificationEntry {
  certificationName: string;
  issuingAuthority: string;
  issueYear: number;
}

/**
 * Private operator credentials. `supportingDocumentUrl` is never returned by
 * public doctor APIs and must only be rendered inside the authenticated
 * operator/admin interface.
 */
export interface BmdcCredentials {
  registrationNumber?: string;
  supportingDocumentUrl?: string;
}

export interface HospitalInfo {
  hospitalName?: string;
  hospitalAddress?: string;
  position?: string;
}

/** Response projection: fee is exposed in minor units and derived major units. */
export interface ConsultationInfo {
  consultationFeeMinorUnits?: number;
  consultationFee?: number;
  consultationCurrency?: SupportedCurrency;
  consultationDuration?: number;
  consultationModes?: ConsultationMode[];
}

/**
 * Exact PUT payload accepted by `validateProfessionalProfileInput`.
 * Only `consultationFee` (major units) may be sent; `consultationFeeMinorUnits`
 * is a backend-derived response field and is intentionally excluded here.
 */
export interface ConsultationInfoInput {
  consultationFee?: number;
  consultationCurrency?: SupportedCurrency;
  consultationDuration?: number;
  consultationModes?: ConsultationMode[];
}

export interface ProfessionalProfileData {
  designation?: string;
  biography?: string;
  yearsOfExperience?: number;
  specialties?: string[];
  conditionsTreated?: string[];
  languages?: string[];
  education?: EducationEntry[];
  certifications?: CertificationEntry[];
  bmdcCredentials?: BmdcCredentials;
  hospitalInfo?: HospitalInfo;
  consultationInfo?: ConsultationInfo;
}

export interface ProfessionalProfileInput {
  designation?: string;
  biography?: string;
  yearsOfExperience?: number;
  specialties?: string[];
  conditionsTreated?: string[];
  languages?: string[];
  education?: EducationEntry[];
  certifications?: CertificationEntry[];
  bmdcCredentials?: BmdcCredentials;
  hospitalInfo?: HospitalInfo;
  consultationInfo?: ConsultationInfoInput;
}

/** Public-safe projection exposed only after Admin approval. */
export interface PublicProfessionalProfile {
  designation?: string;
  biography?: string;
  yearsOfExperience?: number;
  specialties?: string[];
  conditionsTreated?: string[];
  languages?: string[];
  education?: EducationEntry[];
  certifications?: CertificationEntry[];
  bmdcRegistrationNumber?: string;
  hospitalInfo?: HospitalInfo;
  consultationInfo?: ConsultationInfo;
  verifiedAt?: string;
}

export interface DoctorProfileVerificationStatusView {
  verificationStatus: ProfileVerificationStatus;
  rejectionReason?: string;
  submittedAt?: string;
  reviewedAt?: string;
  approvedAt?: string;
  hasApprovedPublicProfile: boolean;
}

export interface DoctorOwnProfileResponseData {
  operatorId: string;
  verificationStatus: ProfileVerificationStatus;
  draft: ProfessionalProfileData;
  submittedSnapshot?: ProfessionalProfileData;
  approvedPublicProfile?: PublicProfessionalProfile;
  rejectionReason?: string;
  submittedAt?: string;
  reviewedAt?: string;
  approvedAt?: string;
  hasApprovedPublicProfile: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type DoctorProfileApiResult<T> =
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
  if (status === 400) return "Please check the entered details and try again.";
  if (status === 401) return "Your session has expired. Please sign in again.";
  if (status === 403) {
    return "Only operator accounts can manage professional profiles.";
  }
  if (status === 404) {
    return `The requested resource could not be found while attempting to ${action}.`;
  }
  if (status === 409) {
    return "Your professional profile changed meanwhile. Please refresh and try again.";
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
): DoctorProfileApiResult<T> {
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

export async function fetchOwnDoctorProfileRequest(
  fetchWithAuth: AuthFetchFn,
  signal?: AbortSignal,
): Promise<DoctorProfileApiResult<DoctorOwnProfileResponseData>> {
  try {
    const response = await fetchWithAuth("/api/doctor-profiles/me", {
      method: "GET",
      signal,
    });
    const body = await parseJsonSafe<
      ApiSuccessResponse<DoctorOwnProfileResponseData> | ApiErrorResponse
    >(response);

    if (
      !response.ok ||
      !body ||
      !body.success ||
      !body.data ||
      body.data.operatorId === undefined
    ) {
      return handleErrorResult(response, body, "load your professional profile");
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
        "Could not reach the CareSync server to load your professional profile.",
    };
  }
}

export async function updateOwnDoctorProfileRequest(
  fetchWithAuth: AuthFetchFn,
  payload: ProfessionalProfileInput,
): Promise<DoctorProfileApiResult<DoctorOwnProfileResponseData>> {
  if (Object.keys(payload).length === 0) {
    return {
      ok: false,
      status: 400,
      code: "VALIDATION_ERROR",
      message: "At least one professional profile field must be provided.",
    };
  }

  try {
    const response = await fetchWithAuth("/api/doctor-profiles/me", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await parseJsonSafe<
      ApiSuccessResponse<DoctorOwnProfileResponseData> | ApiErrorResponse
    >(response);

    if (
      !response.ok ||
      !body ||
      !body.success ||
      !body.data ||
      body.data.operatorId === undefined
    ) {
      return handleErrorResult(response, body, "save your professional profile");
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message:
        "Could not reach the CareSync server while saving your professional profile.",
    };
  }
}

export async function submitOwnDoctorProfileRequest(
  fetchWithAuth: AuthFetchFn,
): Promise<DoctorProfileApiResult<DoctorOwnProfileResponseData>> {
  try {
    const response = await fetchWithAuth("/api/doctor-profiles/me/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    const body = await parseJsonSafe<
      ApiSuccessResponse<DoctorOwnProfileResponseData> | ApiErrorResponse
    >(response);

    if (
      !response.ok ||
      !body ||
      !body.success ||
      !body.data ||
      body.data.operatorId === undefined
    ) {
      return handleErrorResult(response, body, "submit your professional profile");
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message:
        "Could not reach the CareSync server while submitting your professional profile.",
    };
  }
}

export async function fetchOwnDoctorProfileStatusRequest(
  fetchWithAuth: AuthFetchFn,
  signal?: AbortSignal,
): Promise<DoctorProfileApiResult<DoctorProfileVerificationStatusView>> {
  try {
    const response = await fetchWithAuth("/api/doctor-profiles/me/status", {
      method: "GET",
      signal,
    });
    const body = await parseJsonSafe<
      ApiSuccessResponse<DoctorProfileVerificationStatusView> | ApiErrorResponse
    >(response);

    if (
      !response.ok ||
      !body ||
      !body.success ||
      !body.data ||
      body.data.verificationStatus === undefined
    ) {
      return handleErrorResult(response, body, "load your verification status");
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
        "Could not reach the CareSync server to load your verification status.",
    };
  }
}
