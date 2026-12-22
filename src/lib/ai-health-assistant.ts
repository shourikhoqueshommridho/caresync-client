import { API_BASE_URL, type ApiErrorResponse, type ApiSuccessResponse } from "./auth";

export const AI_ASSISTANT_MAX_MESSAGES = 20;
export const AI_ASSISTANT_MAX_MESSAGE_LENGTH = 2_000;

export interface AiAssistantMessagePayload {
  role: "user" | "assistant";
  content: string;
}

export interface AiAssistantResponseData {
  reply: string;
  disclaimer: string;
  isEmergency: boolean;
  provider: string;
  model?: string;
}

export type AiAssistantApiResult =
  | { ok: true; message: string; data: AiAssistantResponseData }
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

/**
 * Calls the CareSync backend AI Health Assistant endpoint using the centralized API base URL.
 * Never calls Gemini directly from the browser and never sends provider credentials.
 */
export async function sendAiHealthAssistantMessage(
  messages: AiAssistantMessagePayload[],
  signal?: AbortSignal,
): Promise<AiAssistantApiResult> {
  const endpoint = `${API_BASE_URL}/api/ai-health-assistant`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ messages }),
      signal,
    });

    const body = await parseJsonSafe<
      ApiSuccessResponse<AiAssistantResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.reply) {
      const errorCode = body && !body.success ? body.error?.code : undefined;
      const errorMessage =
        body && typeof body.message === "string" && body.message.trim().length > 0
          ? body.message
          : "Unable to retrieve a response from the AI service right now. Please try again.";

      return {
        ok: false,
        status: response.status,
        code: errorCode,
        message: errorMessage,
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
      code: "NETWORK_ERROR",
      message:
        "Could not reach the CareSync backend service. Check your connection and confirm the server is running.",
    };
  }
}
