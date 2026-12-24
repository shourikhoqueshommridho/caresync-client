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

export type AllowedProfileImageMimeType =
  | "image/jpeg"
  | "image/png"
  | "image/webp";

export const MAX_PROFILE_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const ALLOWED_IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"] as const;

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
    return "Image size exceeds the 2 MB limit. Please select a smaller image.";
  }
  return null;
}

function resolveAvatarMimeType(file: File): AllowedProfileImageMimeType | null {
  const normalizedType = file.type.trim().toLowerCase();
  if (normalizedType === "image/jpeg" || normalizedType === "image/jpg") {
    return "image/jpeg";
  }
  if (normalizedType === "image/png") {
    return "image/png";
  }
  if (normalizedType === "image/webp") {
    return "image/webp";
  }

  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")) {
    return "image/jpeg";
  }
  if (lowerName.endsWith(".png")) {
    return "image/png";
  }
  if (lowerName.endsWith(".webp")) {
    return "image/webp";
  }
  return null;
}

function readFileAsRawBase64(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new Error("Could not read image file."));
        return;
      }
      const commaIndex = result.indexOf(",");
      if (commaIndex === -1) {
        reject(new Error("Invalid encoded image data."));
        return;
      }
      const base64 = result.slice(commaIndex + 1).trim();
      if (!base64) {
        reject(new Error("Selected image file is empty."));
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => {
      reject(new Error("Could not read the selected image file."));
    };
    reader.readAsDataURL(file);
  });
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
 * Uploads and saves the authenticated user's profile picture via the backend's
 * POST /api/profile/me/avatar endpoint (ImgBB credentials remain server-only).
 */
export async function uploadMyProfileAvatarRequest(
  fetchWithAuth: AuthFetchFn,
  file: File,
): Promise<ProfileApiResult<SelfProfile>> {
  const validationError = validateProfileImageFile(file);
  if (validationError) {
    return {
      ok: false,
      status: 400,
      code: "VALIDATION_ERROR",
      message: validationError,
    };
  }

  const mimeType = resolveAvatarMimeType(file);
  if (!mimeType) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_IMAGE_FORMAT",
      message: "Invalid file format. Please select a JPG, JPEG, PNG, or WebP image.",
    };
  }

  let imageBase64: string;
  try {
    imageBase64 = await readFileAsRawBase64(file);
  } catch {
    return {
      ok: false,
      status: 400,
      code: "FILE_READ_ERROR",
      message: "Could not read the selected image file. Please try again.",
    };
  }

  try {
    const response = await fetchWithAuth("/api/profile/me/avatar", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        imageBase64,
        mimeType,
        fileName: file.name,
      }),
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
              : response.status === 413
                ? "Image size exceeds the 2 MB limit. Please select a smaller image."
                : response.status === 429
                  ? "Too many upload attempts. Please wait and try again."
                  : response.status === 503
                    ? "Image upload is temporarily unavailable on the server."
                    : "Could not upload and save your profile picture.",
      };
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message:
        "Network error while uploading your profile picture. Please check your connection and try again.",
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
