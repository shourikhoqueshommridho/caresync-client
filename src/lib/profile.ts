import type { ApiErrorResponse, ApiSuccessResponse, UserRole } from "./auth";
import type { AuthFetchFn } from "./admin";
import type { DoctorDepartmentRef, SupportedCurrency } from "./doctor-directory";

export interface SelfProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  profileImage?: string;
  phone?: string;
  bio?: string;
  location?: string;
  department?: DoctorDepartmentRef;
  specialties: string[];
  consultationFeeMinorUnits?: number;
  consultationCurrency?: SupportedCurrency;
  operatorApprovalStatus?: string;
  createdAt: string;
  updatedAt: string;
}

export type ProfileApiResult<T> =
  | { ok: true; message: string; data: T }
  | { ok: false; status: number; code?: string; message: string };

export type ImgBBUploadResult =
  | { ok: true; url: string }
  | { ok: false; message: string };

export const MAX_PROFILE_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const ALLOWED_IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"] as const;

interface ImgBBApiResponse {
  success?: boolean;
  status?: number;
  data?: {
    url?: string;
    display_url?: string;
  };
  error?: {
    message?: string;
    code?: number;
  };
}

/**
 * Validates that an external image URL uses http: or https: and fits within
 * the backend's 500-character limit before rendering or saving.
 */
export function isSafeHttpUrl(rawUrl: string | undefined): rawUrl is string {
  if (!rawUrl || rawUrl.trim().length === 0 || rawUrl.trim().length > 500) {
    return false;
  }
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function validateProfileImageFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const hasAllowedExtension = ALLOWED_IMAGE_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext),
  );
  const hasAllowedMime =
    file.type.length > 0 && ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase());

  if (!hasAllowedMime && !hasAllowedExtension) {
    return "Invalid file format. Please select a JPG, JPEG, PNG, or WebP image.";
  }
  if (file.type.length > 0 && !hasAllowedMime) {
    return "Invalid file type. Please select a JPG, JPEG, PNG, or WebP image.";
  }
  if (file.size === 0) {
    return "The selected file is empty. Please choose another image.";
  }
  if (file.size > MAX_PROFILE_IMAGE_BYTES) {
    return "Image size exceeds the 5 MB limit. Please select a smaller image.";
  }
  return null;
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

/**
 * Uploads an image file directly to ImgBB using NEXT_PUBLIC_IMGBB_API_KEY.
 * Never sets a manual Content-Type header for FormData and never logs secrets.
 */
export async function uploadImageToImgBB(
  file: File,
): Promise<ImgBBUploadResult> {
  const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      message:
        "Image upload is not configured (missing NEXT_PUBLIC_IMGBB_API_KEY).",
    };
  }

  const formData = new FormData();
  formData.append("image", file);

  try {
    const response = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        body: formData,
      },
    );

    const body = await parseJsonSafe<ImgBBApiResponse>(response);

    if (!response.ok || !body?.success) {
      const errorMessage =
        body?.error?.message && typeof body.error.message === "string"
          ? body.error.message
          : "ImgBB could not process this image. Please try again.";
      return { ok: false, message: errorMessage };
    }

    const hostedUrl = body.data?.url ?? body.data?.display_url;
    if (!isSafeHttpUrl(hostedUrl)) {
      return {
        ok: false,
        message: "ImgBB returned an invalid or unsupported image URL.",
      };
    }

    return { ok: true, url: hostedUrl.trim() };
  } catch {
    return {
      ok: false,
      message:
        "Network error while uploading image to ImgBB. Please check your connection and try again.",
    };
  }
}

export async function getMyProfileRequest(
  fetchWithAuth: AuthFetchFn,
  signal?: AbortSignal,
): Promise<ProfileApiResult<SelfProfile>> {
  try {
    const response = await fetchWithAuth("/api/profile/me", {
      method: "GET",
      signal,
    });
    const body = await parseJsonSafe<
      ApiSuccessResponse<SelfProfile> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.id) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : "Unable to load your profile.",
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
      message: "Could not reach the CareSync server to load your profile.",
    };
  }
}

/**
 * Persists a validated hosted image URL using the backend's exact PATCH /api/profile/me
 * contract (request field: `avatarUrl`, stored in MongoDB `User.profileImage`).
 */
export async function updateMyProfileAvatarRequest(
  fetchWithAuth: AuthFetchFn,
  avatarUrl: string,
): Promise<ProfileApiResult<SelfProfile>> {
  if (!isSafeHttpUrl(avatarUrl)) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_URL",
      message: "Only valid http(s) image URLs can be saved.",
    };
  }

  try {
    const response = await fetchWithAuth("/api/profile/me", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ avatarUrl: avatarUrl.trim() }),
    });
    const body = await parseJsonSafe<
      ApiSuccessResponse<SelfProfile> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.id) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : response.status === 401
              ? "Your session has expired. Please sign in again."
              : "Could not save your profile picture to CareSync.",
      };
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message:
        "Network error while saving your profile picture. Please try again.",
    };
  }
}

/**
 * Updates the authenticated operator's medical department via PATCH /api/profile/me.
 */
export async function updateMyDepartmentRequest(
  fetchWithAuth: AuthFetchFn,
  departmentId: string,
): Promise<ProfileApiResult<SelfProfile>> {
  const trimmed = departmentId.trim();
  if (!trimmed) {
    return {
      ok: false,
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Please select a medical department.",
    };
  }

  try {
    const response = await fetchWithAuth("/api/profile/me", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ departmentId: trimmed }),
    });
    const body = await parseJsonSafe<
      ApiSuccessResponse<SelfProfile> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.id) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : response.status === 401
              ? "Your session has expired. Please sign in again."
              : "Could not save your medical department.",
      };
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message:
        "Network error while saving your medical department. Please try again.",
    };
  }
}
