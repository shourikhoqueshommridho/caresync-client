import { API_BASE_URL, type ApiErrorResponse, type ApiSuccessResponse } from "./auth";

export const CONTACT_CATEGORIES = [
  "APPOINTMENT_SUPPORT",
  "PAYMENT_ISSUES",
  "TECHNICAL_SUPPORT",
  "GENERAL_INQUIRY",
] as const;

export type ContactCategory = (typeof CONTACT_CATEGORIES)[number];

export type ContactMessageStatus = "NEW" | "IN_REVIEW" | "RESOLVED";

export interface ContactSubmissionPayload {
  fullName: string;
  email: string;
  subject: string;
  message: string;
  category?: ContactCategory;
}

export interface ContactSubmissionData {
  id: string;
  category: ContactCategory;
  status: ContactMessageStatus;
  createdAt: string;
}

export type ContactApiResult =
  | { ok: true; message: string; data: ContactSubmissionData }
  | { ok: false; status: number; code?: string; message: string };

async function parseJsonSafe(response: Response): Promise<unknown> {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return null;
  }
  try {
    return (await response.json()) as unknown;
  } catch {
    return null;
  }
}

function readErrorMessage(body: unknown, status: number, retryAfter: string | null): string {
  if (typeof body === "object" && body !== null) {
    const maybeError = body as Partial<ApiErrorResponse> & { message?: unknown };
    if (typeof maybeError.message === "string" && maybeError.message.trim().length > 0) {
      return maybeError.message.trim();
    }
  }

  if (status === 429) {
    const seconds = retryAfter && /^\d+$/.test(retryAfter.trim()) ? Number(retryAfter.trim()) : null;
    return seconds
      ? `Too many contact submissions. Please wait ${seconds} seconds and try again.`
      : "Too many contact submissions. Please wait a while and try again.";
  }

  if (status === 400) {
    return "Please check your entries and fix any validation errors before submitting.";
  }

  if (status >= 500) {
    return "Unable to send your message right now due to a server error. Please try again later.";
  }

  return "Could not submit your message. Please try again.";
}

function readErrorCode(body: unknown): string | undefined {
  if (typeof body === "object" && body !== null) {
    const maybeError = (body as { error?: unknown }).error;
    if (typeof maybeError === "object" && maybeError !== null) {
      const code = (maybeError as { code?: unknown }).code;
      if (typeof code === "string" && code.length > 0) {
        return code;
      }
    }
  }
  return undefined;
}

function isContactSubmissionData(value: unknown): value is ContactSubmissionData {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record["id"] === "string" &&
    record["id"].length > 0 &&
    typeof record["category"] === "string" &&
    (CONTACT_CATEGORIES as readonly string[]).includes(record["category"]) &&
    typeof record["status"] === "string" &&
    typeof record["createdAt"] === "string"
  );
}

/**
 * Submits a validated contact inquiry to POST /api/contact using the same-origin
 * /api proxy rewrite (or NEXT_PUBLIC_API_URL when explicitly configured).
 */
export async function submitContactMessageRequest(
  payload: ContactSubmissionPayload,
): Promise<ContactApiResult> {
  const body: ContactSubmissionPayload = {
    fullName: payload.fullName.trim(),
    email: payload.email.trim().toLowerCase(),
    subject: payload.subject.trim(),
    message: payload.message.trim(),
    ...(payload.category ? { category: payload.category } : {}),
  };

  try {
    const response = await fetch(`${API_BASE_URL}/api/contact`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const parsed = await parseJsonSafe(response);

    if (response.status === 201 && typeof parsed === "object" && parsed !== null) {
      const envelope = parsed as Partial<ApiSuccessResponse<ContactSubmissionData>>;
      if (envelope.success === true && isContactSubmissionData(envelope.data)) {
        return {
          ok: true,
          message:
            typeof envelope.message === "string" && envelope.message.trim().length > 0
              ? envelope.message.trim()
              : "Your message has been received. Our support team will review it shortly.",
          data: envelope.data,
        };
      }
    }

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        code: readErrorCode(parsed),
        message: readErrorMessage(parsed, response.status, response.headers.get("retry-after")),
      };
    }

    return {
      ok: false,
      status: response.status,
      code: "UNEXPECTED_RESPONSE",
      message: "The server returned an unexpected response. Your message was not confirmed as saved.",
    };
  } catch {
    return {
      ok: false,
      status: 0,
      code: "NETWORK_ERROR",
      message:
        "Network error while sending your message. Please check your connection and try again.",
    };
  }
}
