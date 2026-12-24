import type { AdminPaymentStatus, AuthFetchFn } from "@/lib/admin";
import type { ApiErrorResponse, ApiSuccessResponse } from "@/lib/auth";
import type { BookingApiResult } from "@/lib/booking";
import type { SupportedCurrency } from "@/lib/doctor-directory";

export interface GlobalAnalyticsUserStats {
  totalUsers: number;
  totalPatients: number;
  totalOperators: number;
  totalAdmins: number;
  pendingOperators: number;
  approvedOperators: number;
  rejectedOperators: number;
}

export interface GlobalAnalyticsAppointmentStats {
  totalAppointments: number;
  pendingPayment: number;
  confirmed: number;
  inProgress: number;
  completed: number;
  cancelled: number;
  expired: number;
}

export interface GlobalRevenueByCurrency {
  currency: SupportedCurrency;
  totalMinorUnits: number;
  transactionCount: number;
}

export interface PaymentStatusDistributionRow {
  status: AdminPaymentStatus;
  count: number;
  totalByCurrency: Array<{
    currency: SupportedCurrency;
    totalMinorUnits: number;
    count: number;
  }>;
}

export interface DepartmentAppointmentStat {
  departmentName: string;
  departmentSlug: string;
  totalAppointments: number;
  confirmedAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
}

export interface MonthlyRevenueStat {
  month: string;
  currency: SupportedCurrency;
  totalMinorUnits: number;
  transactionCount: number;
}

export interface MonthlyAppointmentTrend {
  month: string;
  total: number;
  confirmed: number;
  completed: number;
  cancelled: number;
}

export interface GlobalAnalyticsData {
  generatedAt: string;
  range: {
    from?: string;
    to?: string;
  };
  users: GlobalAnalyticsUserStats;
  appointments: GlobalAnalyticsAppointmentStats;
  revenueByCurrency: GlobalRevenueByCurrency[];
  totalVerifiedPaidTransactions: number;
  pendingPayments: number;
  failedPayments: number;
  paymentStatusDistribution: PaymentStatusDistributionRow[];
  departmentAppointments: DepartmentAppointmentStat[];
  monthlyRevenue: MonthlyRevenueStat[];
  appointmentTrends: MonthlyAppointmentTrend[];
}

export interface AdminPaymentExportRow {
  id: string;
  providerReference: string;
  patientName: string;
  doctorName: string;
  appointmentId: string;
  consultationType: string;
  amountMinorUnits: number;
  amount: number;
  currency: SupportedCurrency;
  provider: string;
  status: AdminPaymentStatus;
  transactionDate: string;
}

export interface AdminPaymentExportResponseData {
  generatedAt: string;
  filters: {
    search?: string;
    status?: AdminPaymentStatus;
    currency?: SupportedCurrency;
  };
  totalMatched: number;
  exportedCount: number;
  truncated: boolean;
  rows: AdminPaymentExportRow[];
}

async function parseJsonSafe<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchAdminGlobalAnalyticsRequest(
  fetchWithAuth: AuthFetchFn,
  range: { from?: string; to?: string } = {},
  signal?: AbortSignal,
): Promise<BookingApiResult<GlobalAnalyticsData>> {
  const params = new URLSearchParams();
  if (range.from) params.set("from", range.from);
  if (range.to) params.set("to", range.to);
  const query = params.toString();
  const path = query ? `/api/admin/analytics?${query}` : "/api/admin/analytics";

  try {
    const response = await fetchWithAuth(path, { method: "GET", signal });
    const body = await parseJsonSafe<
      ApiSuccessResponse<GlobalAnalyticsData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : "Unable to load global platform analytics.",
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
      message: "Could not reach the CareSync server to load global analytics.",
    };
  }
}

export async function exportAdminPaymentsRequest(
  fetchWithAuth: AuthFetchFn,
  filters: {
    search?: string;
    status?: AdminPaymentStatus;
    currency?: SupportedCurrency;
  } = {},
): Promise<BookingApiResult<AdminPaymentExportResponseData>> {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.status) params.set("status", filters.status);
  if (filters.currency) params.set("currency", filters.currency);
  const query = params.toString();
  const path = query
    ? `/api/admin/payments/export?${query}`
    : "/api/admin/payments/export";

  try {
    const response = await fetchWithAuth(path, { method: "GET" });
    const body = await parseJsonSafe<
      ApiSuccessResponse<AdminPaymentExportResponseData> | ApiErrorResponse
    >(response);

    if (!response.ok || !body || !body.success || !body.data) {
      return {
        ok: false,
        status: response.status,
        code: body && !body.success ? body.error?.code : undefined,
        message:
          body && typeof body.message === "string"
            ? body.message
            : "Unable to export transactions.",
      };
    }

    return { ok: true, message: body.message, data: body.data };
  } catch {
    return {
      ok: false,
      status: 0,
      message: "Could not reach the CareSync server to export transactions.",
    };
  }
}
