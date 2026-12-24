import type { AuthFetchFn, PaginationMeta } from "./admin";
import type { ApiErrorResponse, ApiSuccessResponse } from "./auth";
import type { BookingApiResult } from "./booking";
import type { SupportedCurrency } from "./doctor-directory";

export type PaymentTransactionStatus =
  | "INITIATED"
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "CANCELLED"
  | "REFUNDED";

export type PaymentReconciliationStatus = "NONE" | "MANUAL_REFUND_REQUIRED";

export interface SafePayment {
  id: string;
  appointmentId: string;
  patientId: string;
  operatorId?: string;
  amountMinorUnits: number;
  currency: SupportedCurrency;
  provider: string;
  providerReference?: string;
  status: PaymentTransactionStatus;
  reconciliationStatus: PaymentReconciliationStatus;
  reconciliationReason?: string;
  reconciliationFlaggedAt?: string;
  idempotencyKey: string;
  verifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InitiateSslcommerzResponseData {
  payment: SafePayment;
  gatewayUrl: string;
  tranId: string;
}

export interface PaymentListResponseData {
  payments: SafePayment[];
  pagination: PaginationMeta;
}

export interface PaymentStatusResponseData {
  payment: SafePayment;
  appointmentStatus?: string;
  appointmentPaymentStatus?: string;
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

export function formatPaymentProviderLabel(provider: string): string {
  if (provider.toLowerCase() === "sslcommerz") {
    return "SSLCommerz";
  }
  return provider.toUpperCase();
}

const ALLOWED_SSLCOMMERZ_REDIRECT_HOSTS: ReadonlySet<string> = new Set([
  "sandbox.sslcommerz.com",
  "securepay.sslcommerz.com",
]);

export function isSafeGatewayRedirectUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:") {
      return false;
    }
    if (parsed.username !== "" || parsed.password !== "") {
      return false;
    }
    if (parsed.port !== "") {
      return false;
    }
    return ALLOWED_SSLCOMMERZ_REDIRECT_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export async function initiateSslcommerzPaymentRequest(
  fetchWithAuth: AuthFetchFn,
  appointmentId: string,
  idempotencyKey?: string,
): Promise<BookingApiResult<InitiateSslcommerzResponseData>> {
  try {
    const response = await fetchWithAuth("/api/payments/sslcommerz/initiate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        appointmentId,
        ...(idempotencyKey ? { idempotencyKey } : {}),
      }),
    });

    const body = await parseJsonSafe<
      ApiSuccessResponse<InitiateSslcommerzResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.gatewayUrl) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : "Unable to initiate payment checkout right now.",
      };
    }

    if (
      !body.data.payment ||
      !Number.isSafeInteger(body.data.payment.amountMinorUnits) ||
      body.data.payment.amountMinorUnits <= 0 ||
      body.data.payment.currency.toUpperCase() !== "BDT"
    ) {
      return {
        ok: false,
        status: 400,
        code: "INVALID_PAYMENT_AMOUNT",
        message: "Received an invalid payment amount or currency from the server.",
      };
    }

    if (!isSafeGatewayRedirectUrl(body.data.gatewayUrl)) {
      return {
        ok: false,
        status: 502,
        code: "PAYMENT_GATEWAY_INVALID_RESPONSE",
        message: "Received an invalid payment gateway redirect URL.",
      };
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message: "Could not reach the CareSync server to start payment checkout.",
    };
  }
}

export async function fetchMyPaymentsRequest(
  fetchWithAuth: AuthFetchFn,
  options: { page?: number; limit?: number } = {},
  signal?: AbortSignal,
): Promise<BookingApiResult<PaymentListResponseData>> {
  const params = new URLSearchParams({
    page: String(options.page ?? 1),
    limit: String(options.limit ?? 20),
  });

  try {
    const response = await fetchWithAuth(`/api/payments/my?${params.toString()}`, {
      method: "GET",
      signal,
    });
    const body = await parseJsonSafe<
      ApiSuccessResponse<PaymentListResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : "Unable to load your payment history.",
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
      message: "Could not reach the CareSync server to load payment history.",
    };
  }
}

export async function fetchPaymentStatusByTranIdRequest(
  fetchWithAuth: AuthFetchFn,
  tranId: string,
  signal?: AbortSignal,
): Promise<BookingApiResult<PaymentStatusResponseData>> {
  const trimmed = tranId.trim();
  if (!trimmed) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_TRAN_ID",
      message: "Missing transaction reference.",
    };
  }

  try {
    const response = await fetchWithAuth(
      `/api/payments/status/${encodeURIComponent(trimmed)}`,
      { method: "GET", signal },
    );
    const body = await parseJsonSafe<
      ApiSuccessResponse<PaymentStatusResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data?.payment) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : "Unable to verify payment status from the server.",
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
      message: "Could not reach the CareSync server to verify payment status.",
    };
  }
}

export interface PaymentReceiptFeeLine {
  label: string;
  amountMinorUnits: number;
  amount: number;
}

export interface PaymentReceiptData {
  receiptNumber: string;
  paymentId: string;
  transactionId: string;
  provider: string;
  status: "PAID";
  currency: string;
  amountMinorUnits: number;
  amount: number;
  paidAt: string;
  createdAt: string;
  reconciliationStatus: string;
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
    consultationModes: string[];
    status: string;
  };
  feeBreakdown: PaymentReceiptFeeLine[];
}

export async function fetchPaymentReceiptRequest(
  fetchWithAuth: AuthFetchFn,
  paymentId: string,
  signal?: AbortSignal,
): Promise<BookingApiResult<PaymentReceiptData>> {
  const trimmed = paymentId.trim();
  if (!trimmed) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_PAYMENT_ID",
      message: "Missing payment ID.",
    };
  }

  try {
    const response = await fetchWithAuth(
      `/api/payments/${encodeURIComponent(trimmed)}/receipt`,
      { method: "GET", signal },
    );
    const body = await parseJsonSafe<
      ApiSuccessResponse<PaymentReceiptData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : "Unable to load payment receipt from the server.",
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
      message: "Could not reach the CareSync server to download the receipt.",
    };
  }
}
