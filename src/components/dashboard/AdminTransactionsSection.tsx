"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileSpreadsheet,
  FileText,
  Loader2,
  RefreshCw,
  Search,
} from "lucide-react";
import {
  listAdminPaymentsRequest,
  type AdminPaymentRecord,
  type AdminPaymentStatus,
  type AdminRevenueByCurrency,
  type AuthFetchFn,
  type PaginationMeta,
} from "@/lib/admin";
import { exportAdminPaymentsRequest } from "@/lib/admin-analytics";
import {
  downloadTransactionsCsv,
  downloadTransactionsPdf,
} from "@/lib/admin-export";
import { formatConsultationFee, type SupportedCurrency } from "@/lib/doctor-directory";
import { formatPaymentProviderLabel } from "@/lib/payments";

interface AdminTransactionsSectionProps {
  fetchWithAuth: AuthFetchFn;
}

const TRANSACTIONS_PER_PAGE = 10;

function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusClasses(status: AdminPaymentStatus): string {
  if (status === "PAID") {
    return "border border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (status === "FAILED" || status === "CANCELLED") {
    return "border border-[#f1b8c2] bg-[#fff1f3] text-[#98263d]";
  }
  if (status === "REFUNDED") {
    return "border border-slate-200 bg-slate-100 text-slate-700";
  }
  return "border border-amber-200 bg-amber-50 text-amber-800";
}

export default function AdminTransactionsSection({
  fetchWithAuth,
}: AdminTransactionsSectionProps) {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | AdminPaymentStatus>("ALL");
  const [currencyFilter, setCurrencyFilter] = useState<"ALL" | SupportedCurrency>("ALL");
  const [page, setPage] = useState(1);

  const [payments, setPayments] = useState<AdminPaymentRecord[]>([]);
  const [revenueByCurrency, setRevenueByCurrency] = useState<AdminRevenueByCurrency[]>([]);
  const [totalPaidTransactions, setTotalPaidTransactions] = useState(0);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: TRANSACTIONS_PER_PAGE,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [exportingFormat, setExportingFormat] = useState<"csv" | "pdf" | null>(null);
  const [exportFeedback, setExportFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;

    const loadTransactions = async () => {
      setIsLoading(true);
      setErrorMessage(null);

      const result = await listAdminPaymentsRequest(fetchWithAuth, {
        page,
        limit: TRANSACTIONS_PER_PAGE,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
        ...(currencyFilter !== "ALL" ? { currency: currencyFilter } : {}),
      });

      if (!active) return;

      if (!result.ok) {
        setPayments([]);
        setErrorMessage(result.message);
        setIsLoading(false);
        return;
      }

      setPayments(result.data.payments);
      setPagination(result.data.pagination);
      setRevenueByCurrency(result.data.revenueByCurrency);
      setTotalPaidTransactions(result.data.totalPaidTransactions);
      setIsLoading(false);
    };

    void loadTransactions();
    return () => {
      active = false;
    };
  }, [currencyFilter, debouncedSearch, fetchWithAuth, page, reloadTick, statusFilter]);

  async function handleExport(format: "csv" | "pdf") {
    if (exportingFormat) return;
    setExportFeedback(null);
    setExportingFormat(format);
    try {
      const result = await exportAdminPaymentsRequest(fetchWithAuth, {
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
        ...(currencyFilter !== "ALL" ? { currency: currencyFilter } : {}),
      });
      if (!result.ok) {
        setExportFeedback({ type: "error", message: result.message });
        return;
      }
      if (format === "csv") {
        downloadTransactionsCsv(result.data);
      } else {
        downloadTransactionsPdf(result.data);
      }
      const truncatedNote = result.data.truncated
        ? ` (capped at ${result.data.exportedCount} of ${result.data.totalMatched} matched records)`
        : "";
      setExportFeedback({
        type: "success",
        message: `Exported ${result.data.exportedCount} transaction${result.data.exportedCount === 1 ? "" : "s"} as ${format.toUpperCase()}${truncatedNote}.`,
      });
    } catch {
      setExportFeedback({
        type: "error",
        message: `Could not generate transactions ${format.toUpperCase()} export.`,
      });
    } finally {
      setExportingFormat(null);
    }
  }

  return (
    <section className="rounded-2xl border border-[#e3eaf6] bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-extrabold text-navy">Transactions &amp; Payments</h2>
          <p className="mt-1 text-[13px] text-slate-ink">
            Verified gateway transaction audit from MongoDB. Revenue counts strictly PAID transactions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isLoading || exportingFormat !== null}
            onClick={() => void handleExport("csv")}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#dce6f7] bg-white px-3 py-2 text-[12px] font-bold text-navy transition-colors hover:bg-[#f4f7fc] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {exportingFormat === "csv" ? (
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            ) : (
              <FileSpreadsheet size={14} aria-hidden="true" />
            )}
            Export CSV
          </button>
          <button
            type="button"
            disabled={isLoading || exportingFormat !== null}
            onClick={() => void handleExport("pdf")}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#cfe0ff] bg-[#eef4ff] px-3 py-2 text-[12px] font-bold text-primary transition-colors hover:bg-[#dce8ff] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {exportingFormat === "pdf" ? (
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            ) : (
              <FileText size={14} aria-hidden="true" />
            )}
            Export PDF
          </button>
          <button
            type="button"
            onClick={() => setReloadTick((prev) => prev + 1)}
            disabled={isLoading}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#dce6f7] bg-white px-3 py-2 text-[12px] font-bold text-navy transition-colors hover:bg-[#f4f7fc] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {exportFeedback && (
        <div
          role={exportFeedback.type === "error" ? "alert" : "status"}
          className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-[12.5px] font-medium ${
            exportFeedback.type === "error"
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {exportFeedback.type === "error" ? (
            <AlertCircle size={15} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={15} aria-hidden="true" />
          )}
          <span>{exportFeedback.message}</span>
        </div>
      )}

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wide text-[#58698b]">
            Verified Paid Transactions
          </p>
          <p className="mt-1 text-[22px] font-extrabold text-navy">
            {isLoading ? "…" : totalPaidTransactions}
          </p>
        </div>
        {revenueByCurrency.length > 0 ? (
          revenueByCurrency.map((row) => (
            <div
              key={row.currency}
              className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4"
            >
              <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-800">
                Paid Revenue ({row.currency})
              </p>
              <p className="mt-1 text-[22px] font-extrabold text-emerald-900">
                {formatConsultationFee(row.totalMinorUnits, row.currency)}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-emerald-800">
                {row.transactionCount} verified {row.transactionCount === 1 ? "payment" : "payments"}
              </p>
            </div>
          ))
        ) : (
          <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#58698b]">
              Paid Revenue (BDT)
            </p>
            <p className="mt-1 text-[22px] font-extrabold text-navy">
              {isLoading ? "…" : formatConsultationFee(0, "BDT")}
            </p>
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#64748b]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.currentTarget.value)}
            placeholder="Search by transaction ID, patient name, or email…"
            aria-label="Search transactions"
            className="w-full rounded-xl border border-[#dce6f7] bg-[#f8faff] py-2 pl-9 pr-3 text-[13px] text-navy outline-none transition-colors focus:border-primary focus:bg-white"
          />
        </div>

        <select
          aria-label="Filter by payment status"
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.currentTarget.value as "ALL" | AdminPaymentStatus);
            setPage(1);
          }}
          className="cursor-pointer rounded-xl border border-[#dce6f7] bg-white px-3 py-2 text-[13px] font-semibold text-navy outline-none focus:border-primary"
        >
          <option value="ALL">All Statuses</option>
          <option value="PAID">Paid</option>
          <option value="PENDING">Pending</option>
          <option value="INITIATED">Initiated</option>
          <option value="FAILED">Failed</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="REFUNDED">Refunded</option>
        </select>

        <select
          aria-label="Filter by currency"
          value={currencyFilter}
          onChange={(event) => {
            setCurrencyFilter(event.currentTarget.value as "ALL" | SupportedCurrency);
            setPage(1);
          }}
          className="cursor-pointer rounded-xl border border-[#dce6f7] bg-white px-3 py-2 text-[13px] font-semibold text-navy outline-none focus:border-primary"
        >
          <option value="ALL">All Currencies</option>
          <option value="BDT">BDT</option>
          <option value="USD">USD</option>
          <option value="EUR">EUR</option>
          <option value="GBP">GBP</option>
        </select>
      </div>

      {isLoading ? (
        <div className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] px-5 py-12 text-[13px] font-medium text-slate-ink">
          <Loader2 size={18} className="animate-spin text-primary" aria-hidden="true" />
          Loading transactions…
        </div>
      ) : errorMessage ? (
        <div
          role="alert"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f1b8c2] bg-[#fff1f3] px-4 py-4 text-[13px] text-[#98263d]"
        >
          <div className="flex items-center gap-2">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setReloadTick((prev) => prev + 1)}
            className="cursor-pointer rounded-lg border border-[#e7a1af] bg-white px-3 py-1.5 text-[12px] font-bold text-[#98263d] hover:bg-[#fff7f8]"
          >
            Retry
          </button>
        </div>
      ) : payments.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] px-5 py-12 text-center">
          <CreditCard size={30} className="mx-auto text-[#7c94bd]" aria-hidden="true" />
          <p className="mt-3 text-[14px] font-bold text-navy">No transactions found</p>
          <p className="mt-1 text-[12px] text-slate-ink">
            Payment attempts matching your filters will appear here.
          </p>
        </div>
      ) : (
        <div className="mt-5 overflow-x-auto rounded-xl border border-[#e3eaf6]">
          <table className="min-w-full divide-y divide-[#eaf0fa] text-left text-[13px]">
            <thead className="bg-[#f8faff] text-[11px] font-bold uppercase tracking-wide text-[#58698b]">
              <tr>
                <th className="px-4 py-3">Transaction ID</th>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Gateway</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf2fb] bg-white">
              {payments.map((payment) => (
                <tr key={payment.id} className="hover:bg-[#f9fbff]">
                  <td className="px-4 py-3 font-mono text-[11.5px] font-bold text-navy">
                    {payment.providerReference ?? payment.id}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-navy">{payment.patientName ?? "Unknown"}</p>
                    <p className="text-[12px] text-slate-ink">
                      {payment.patientEmail ?? payment.patientId}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-extrabold text-navy">
                    {formatConsultationFee(payment.amountMinorUnits, payment.currency)}{" "}
                    <span className="text-[11px] font-semibold text-slate-ink">
                      ({payment.currency})
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[12px] font-medium text-slate-ink">
                    {formatPaymentProviderLabel(payment.provider)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${getStatusClasses(
                        payment.status,
                      )}`}
                    >
                      {payment.status}
                    </span>
                    {payment.reconciliationStatus === "MANUAL_REFUND_REQUIRED" && (
                      <span className="mt-1 block text-[10px] font-bold text-amber-800">
                        Refund review
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-[12px] text-slate-ink">
                    {formatDateTime(payment.verifiedAt ?? payment.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between gap-3 text-[12px] text-slate-ink">
          <span>
            Page <strong className="text-navy">{pagination.page}</strong> of{" "}
            <strong className="text-navy">{pagination.totalPages}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!pagination.hasPrevPage || isLoading}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#dce6f7] bg-white px-3 py-1.5 font-bold text-navy hover:bg-[#f4f7fc] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft size={14} aria-hidden="true" />
              Prev
            </button>
            <button
              type="button"
              disabled={!pagination.hasNextPage || isLoading}
              onClick={() => setPage((prev) => prev + 1)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#dce6f7] bg-white px-3 py-1.5 font-bold text-navy hover:bg-[#f4f7fc] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
