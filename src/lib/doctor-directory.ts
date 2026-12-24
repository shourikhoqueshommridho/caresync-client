import {
  API_BASE_URL,
  type ApiErrorResponse,
  type ApiSuccessResponse,
} from "./auth";
import type { PaginationMeta } from "./admin";
import type { PublicProfessionalProfile } from "./doctor-profile";

export const DOCTOR_SORT_VALUES = [
  "name",
  "-name",
  "createdAt",
  "-createdAt",
  "fee",
  "-fee",
] as const;

export type DoctorSortValue = (typeof DOCTOR_SORT_VALUES)[number];

export const SUPPORTED_CURRENCIES = ["USD", "BDT", "EUR", "GBP"] as const;
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export interface DoctorDepartmentRef {
  id: string;
  name: string;
  slug: string;
}

export interface PublicDoctor {
  id: string;
  name: string;
  profileImage?: string;
  bio?: string;
  location?: string;
  department?: DoctorDepartmentRef;
  specialties: string[];
  consultationFeeMinorUnits?: number;
  currency: SupportedCurrency;
  /** Present only when the doctor has an Admin-approved professional profile snapshot. */
  professionalProfile?: PublicProfessionalProfile;
  createdAt: string;
}

export interface FeaturedDoctor {
  id: string;
  name: string;
  profileImage?: string;
  department?: DoctorDepartmentRef;
  designation?: string;
  specialties: string[];
  yearsOfExperience?: number;
  consultationModes: Array<"video" | "in-person">;
  consultationFeeMinorUnits?: number;
  currency?: SupportedCurrency;
  verifiedAt?: string;
}

export interface FeaturedDoctorsResponseData {
  doctors: FeaturedDoctor[];
}

export interface DoctorListResponseData {
  doctors: PublicDoctor[];
  pagination: PaginationMeta;
}

export interface DoctorResponseData {
  doctor: PublicDoctor;
}

export interface PublicReview {
  id: string;
  operatorId: string;
  rating: number;
  reviewText?: string;
  createdAt: string;
}

export interface ReviewListResponseData {
  reviews: PublicReview[];
  pagination: PaginationMeta;
}

export interface PublicDepartment {
  id: string;
  name: string;
  slug: string;
  description: string;
  iconUrl?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DepartmentListResponseData {
  departments: PublicDepartment[];
  pagination: PaginationMeta;
}

export interface DoctorDirectoryParams {
  page: number;
  limit: number;
  search?: string;
  department?: string;
  location?: string;
  condition?: string;
  minFee?: string;
  maxFee?: string;
  sort: DoctorSortValue;
}

export type DirectoryApiResult<T> =
  | { ok: true; message: string; data: T }
  | { ok: false; status: number; code?: string; message: string };

export const DEFAULT_DIRECTORY_LIMIT = 6;
export const MAX_SEARCH_LENGTH = 100;
export const MAX_FILTER_LENGTH = 150;

const FEE_INPUT_PATTERN = /^\d+(?:\.\d{1,2})?$/;
const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/;

export function isValidObjectId(value: string): boolean {
  return OBJECT_ID_PATTERN.test(value.trim());
}

export function isDoctorSortValue(value: string): value is DoctorSortValue {
  return (DOCTOR_SORT_VALUES as readonly string[]).includes(value);
}

export function isValidFeeInput(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length === 0 || FEE_INPUT_PATTERN.test(trimmed);
}

function normalizePositiveInt(
  rawValue: string | null,
  fallback: number,
  max?: number,
): number {
  if (!rawValue || !/^\d+$/.test(rawValue.trim())) {
    return fallback;
  }

  const parsed = Number.parseInt(rawValue.trim(), 10);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    return fallback;
  }

  if (max !== undefined && parsed > max) {
    return max;
  }

  return parsed;
}

function normalizeTextParam(
  rawValue: string | null,
  maxLength: number,
): string | undefined {
  if (!rawValue) {
    return undefined;
  }

  const trimmed = rawValue.trim();
  if (trimmed.length === 0) {
    return undefined;
  }

  return trimmed.slice(0, maxLength);
}

function normalizeFeeParam(rawValue: string | null): string | undefined {
  if (!rawValue) {
    return undefined;
  }

  const trimmed = rawValue.trim();
  if (!FEE_INPUT_PATTERN.test(trimmed)) {
    return undefined;
  }

  return trimmed;
}

export function parseDoctorDirectorySearchParams(searchParams: {
  get(name: string): string | null;
}): DoctorDirectoryParams {
  const page = normalizePositiveInt(searchParams.get("page"), 1);
  const limit = normalizePositiveInt(
    searchParams.get("limit"),
    DEFAULT_DIRECTORY_LIMIT,
    100,
  );
  const rawSort = searchParams.get("sort")?.trim() ?? "";
  const sort: DoctorSortValue = isDoctorSortValue(rawSort) ? rawSort : "name";

  const search = normalizeTextParam(
    searchParams.get("search"),
    MAX_SEARCH_LENGTH,
  );
  const department = normalizeTextParam(
    searchParams.get("department"),
    MAX_FILTER_LENGTH,
  );
  const location = normalizeTextParam(
    searchParams.get("location"),
    MAX_FILTER_LENGTH,
  );
  const condition = normalizeTextParam(
    searchParams.get("condition"),
    MAX_FILTER_LENGTH,
  );

  let minFee = normalizeFeeParam(searchParams.get("minFee"));
  let maxFee = normalizeFeeParam(searchParams.get("maxFee"));

  if (
    minFee !== undefined &&
    maxFee !== undefined &&
    Number.parseFloat(maxFee) < Number.parseFloat(minFee)
  ) {
    minFee = undefined;
    maxFee = undefined;
  }

  const params: DoctorDirectoryParams = {
    page,
    limit,
    sort,
  };

  if (search !== undefined) params.search = search;
  if (department !== undefined) params.department = department;
  if (location !== undefined) params.location = location;
  if (condition !== undefined) params.condition = condition;
  if (minFee !== undefined) params.minFee = minFee;
  if (maxFee !== undefined) params.maxFee = maxFee;

  return params;
}

export function buildDoctorDirectoryQueryString(
  params: DoctorDirectoryParams,
  options?: { includeDefaults?: boolean },
): string {
  const includeDefaults = options?.includeDefaults ?? false;
  const searchParams = new URLSearchParams();

  if (params.search && params.search.trim().length > 0) {
    searchParams.set("search", params.search.trim());
  }
  if (params.department && params.department.trim().length > 0) {
    searchParams.set("department", params.department.trim());
  }
  if (params.location && params.location.trim().length > 0) {
    searchParams.set("location", params.location.trim());
  }
  if (params.condition && params.condition.trim().length > 0) {
    searchParams.set("condition", params.condition.trim());
  }
  if (params.minFee && params.minFee.trim().length > 0) {
    searchParams.set("minFee", params.minFee.trim());
  }
  if (params.maxFee && params.maxFee.trim().length > 0) {
    searchParams.set("maxFee", params.maxFee.trim());
  }
  if (includeDefaults || params.sort !== "name") {
    searchParams.set("sort", params.sort);
  }
  if (includeDefaults || params.page > 1) {
    searchParams.set("page", String(params.page));
  }
  if (includeDefaults || params.limit !== DEFAULT_DIRECTORY_LIMIT) {
    searchParams.set("limit", String(params.limit));
  }

  return searchParams.toString();
}

export function formatConsultationFee(
  feeMinorUnits: number | undefined,
  currency: SupportedCurrency,
): string {
  if (feeMinorUnits === undefined) {
    return "Fee not listed";
  }

  const amount = feeMinorUnits / 100;

  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(amount % 1 === 0 ? 0 : 2)}`;
  }
}

export function getDoctorInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0 && part.toLowerCase() !== "dr." && part.toLowerCase() !== "dr");
  const source = parts.length > 0 ? parts : name.trim().split(/\s+/);
  return (
    source
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "DR"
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

function buildFallbackErrorMessage(status: number, resource: string): string {
  if (status === 400) {
    return `Invalid ${resource} request parameters. Please check your input and try again.`;
  }
  if (status === 404) {
    return `The requested ${resource} could not be found.`;
  }
  if (status >= 500) {
    return `A server error occurred while loading ${resource}. Please try again shortly.`;
  }
  return `Unable to load ${resource} right now.`;
}

export async function fetchFeaturedDoctorsRequest(
  limit = 4,
  signal?: AbortSignal,
): Promise<DirectoryApiResult<FeaturedDoctorsResponseData>> {
  const safeLimit = Math.min(Math.max(Math.trunc(limit) || 4, 1), 12);

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/doctors/featured?limit=${safeLimit}`,
      {
        method: "GET",
        cache: "no-store",
        signal,
      },
    );

    const body = await parseJsonSafe<
      ApiSuccessResponse<FeaturedDoctorsResponseData> | ApiErrorResponse
    >(response);

    if (
      !response.ok ||
      !body ||
      !body.success ||
      !body.data ||
      !Array.isArray(body.data.doctors)
    ) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : buildFallbackErrorMessage(response.status, "featured specialists"),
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

export async function fetchDepartmentBySlugRequest(
  slug: string,
  signal?: AbortSignal,
): Promise<DirectoryApiResult<{ department: PublicDepartment }>> {
  const trimmedSlug = slug.trim().toLowerCase();
  if (!trimmedSlug) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_DEPARTMENT_SLUG",
      message: "Invalid department slug.",
    };
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/departments/${encodeURIComponent(trimmedSlug)}`,
      {
        method: "GET",
        cache: "no-store",
        signal,
      },
    );

    const body = await parseJsonSafe<
      ApiSuccessResponse<{ department: PublicDepartment }> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.department) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : buildFallbackErrorMessage(response.status, "department"),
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

export async function fetchDoctorsRequest(
  params: DoctorDirectoryParams,
  signal?: AbortSignal,
): Promise<DirectoryApiResult<DoctorListResponseData>> {
  const queryString = buildDoctorDirectoryQueryString(params, {
    includeDefaults: true,
  });

  try {
    const response = await fetch(`${API_BASE_URL}/api/doctors?${queryString}`, {
      method: "GET",
      cache: "no-store",
      signal,
    });

    const body = await parseJsonSafe<
      ApiSuccessResponse<DoctorListResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : buildFallbackErrorMessage(response.status, "specialists"),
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

export async function fetchDoctorByIdRequest(
  id: string,
  signal?: AbortSignal,
): Promise<DirectoryApiResult<DoctorResponseData>> {
  const trimmedId = id.trim();
  if (!isValidObjectId(trimmedId)) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_DOCTOR_ID",
      message: "Invalid doctor ID format.",
    };
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/doctors/${encodeURIComponent(trimmedId)}`,
      {
        method: "GET",
        signal,
      },
    );

    const body = await parseJsonSafe<
      ApiSuccessResponse<DoctorResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.doctor) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : buildFallbackErrorMessage(response.status, "specialist"),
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

export async function fetchDoctorReviewsRequest(
  doctorId: string,
  options?: { page?: number; limit?: number },
  signal?: AbortSignal,
): Promise<DirectoryApiResult<ReviewListResponseData>> {
  const trimmedId = doctorId.trim();
  if (!isValidObjectId(trimmedId)) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_DOCTOR_ID",
      message: "Invalid doctor ID format.",
    };
  }

  const params = new URLSearchParams({
    page: String(options?.page ?? 1),
    limit: String(options?.limit ?? 10),
  });

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/doctors/${encodeURIComponent(trimmedId)}/reviews?${params.toString()}`,
      {
        method: "GET",
        signal,
      },
    );

    const body = await parseJsonSafe<
      ApiSuccessResponse<ReviewListResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : buildFallbackErrorMessage(response.status, "reviews"),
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
      message: "Could not load reviews from the CareSync server.",
    };
  }
}

export async function fetchPublicDepartmentsRequest(
  signal?: AbortSignal,
): Promise<DirectoryApiResult<DepartmentListResponseData>> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/departments?limit=100`, {
      method: "GET",
      signal,
    });

    const body = await parseJsonSafe<
      ApiSuccessResponse<DepartmentListResponseData> | ApiErrorResponse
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
            : buildFallbackErrorMessage(response.status, "departments"),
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
      message: "Could not load departments from the CareSync server.",
    };
  }
}
