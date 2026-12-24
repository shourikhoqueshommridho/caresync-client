"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Download,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { formatConsultationFee } from "@/lib/doctor-directory";
import {
  fetchMyPaymentsRequest,
  fetchPaymentReceiptRequest,
  formatPaymentProviderLabel,
  type PaymentTransactionStatus,
  type SafePayment,
} from "@/lib/payments";
import { downloadPaymentReceiptPdf } from "@/lib/receipt-pdf";

const STATUS_BADGE_STYLES: Readonly<Record<PaymentTransactionStatus, string>> = {
  INITIATED: "border-slate-200 bg-slate-50 text-slate-700",
  PENDING: "border-amber-200 bg-amber-50 text-amber-800",
  PAID: "border-emerald-200 bg-emerald-50 text-emerald-700",
  FAILED: "border-red-200 bg-red-50 text-red-700",
  CANCELLED: "border-slate-200 bg-slate-100 text-slate-600",
  REFUNDED: "border-indigo-200 bg-indigo-50 text-indigo-700",
};

type PaymentsLoadState =
  | { status: "loading" }
  | {
      status: "success";
      payments: SafePayment[];
      total: number;
      totalPages: number;
    }
  | { status: "error"; message: string };

type ReceiptFeedback =
  | { type: "error"; message: string }
  | { type: "success"; message: string }
  | null;

export default function PatientPaymentsSection() {
  const { fetchWithAuth } = useAuth();
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);
  const [state, setState] = useState<PaymentsLoadState>({ status: "loading" });
  const [downloadingPaymentId, setDownloadingPaymentId] = useState<string | null>(null);
  const [receiptFeedback, setReceiptFeedback] = useState<ReceiptFeedback>(null);

  async function handleDownloadReceipt(payment: SafePayment) {
    if (payment.status !== "PAID" || downloadingPaymentId) {
      return;
    }

    setReceiptFeedback(null);
    setDownloadingPaymentId(payment.id);
    try {
      const result = await fetchPaymentReceiptRequest(fetchWithAuth, payment.id);
      if (!result.ok) {
        setReceiptFeedback({
          type: "error",
          message: result.message || "Unable to download payment receipt.",
        });
        return;
      }

      if (result.data.status !== "PAID") {
        setReceiptFeedback({
          type: "error",
          message: "Receipts are only available for verified PAID payments.",
        });
        return;
      }

      downloadPaymentReceiptPdf(result.data);
      setReceiptFeedback({
        type: "success",
        message: `Receipt ${result.data.receiptNumber} downloaded.`,
      });
    } catch {
      setReceiptFeedback({
        type: "error",
        message: "Something went wrong while generating your receipt PDF.",
      });
    } finally {
      setDownloadingPaymentId(null);
    }
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadPayments() {
      try {
        const result = await fetchMyPaymentsRequest(
          fetchWithAuth,
          { page, limit: 10 },
          controller.signal,
        );
        if (controller.signal.aborted) return;

        if (!result.ok) {
          setState({ status: "error", message: result.message });
          return;
        }

        setState({
          status: "success",
          payments: result.data.payments,
          total: result.data.pagination.total,
          totalPages: result.data.pagination.totalPages,
        });
      } catch (error) {
        if (
          controller.signal.aborted ||
          (error instanceof DOMException && error.name === "AbortError")
        ) {
          return;
        }
        setState({
          status: "error",
          message: "Could not load your payment history from the server.",
        });
      }
    }

    void loadPayments();
    return () => controller.abort();
  }, [fetchWithAuth, page, reloadTick]);

  return (
    <section className="rounded-2xl border border-[#e3eaf6] bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-extrabold text-navy">
            Payment History
          </h2>
          <p className="mt-1 text-[13px] text-slate-ink">
            Verified SSLCommerz transaction records linked to your CareSync
            appointments.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setReceiptFeedback(null);
            setState({ status: "loading" });
            setReloadTick((t) => t + 1);
          }}
          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#d6e2f5] bg-white px-3.5 text-[12px] font-bold text-navy hover:bg-[#f4f7fc]"
        >
          <RefreshCw size={13} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {state.status === "loading" && (
        <div className="mt-6 flex items-center justify-center gap-2 py-10 text-[13px] text-slate-ink">
          <Loader2 size={16} className="animate-spin text-primary" aria-hidden="true" />
          Loading payment records…
        </div>
      )}

      {state.status === "error" && (
        <div
          role="alert"
          className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-800"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle size={15} aria-hidden="true" />
            {state.message}
          </span>
        </div>
      )}

      {state.status === "success" && state.payments.length === 0 && (
        <div className="mt-5 rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] px-5 py-12 text-center">
          <CreditCard
            size={30}
            className="mx-auto text-[#7c94bd]"
            aria-hidden="true"
          />
          <p className="mt-3 text-[14px] font-bold text-navy">
            No payment transactions yet
          </p>
          <p className="mt-1 text-[12px] text-slate-ink">
            Transactions will appear here once you initiate checkout for an
            appointment.
          </p>
        </div>
      )}

      {receiptFeedback && (
        <div
          role={receiptFeedback.type === "error" ? "alert" : "status"}
          className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-[12.5px] font-medium ${
            receiptFeedback.type === "error"
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {receiptFeedback.type === "error" ? (
            <AlertCircle size={15} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={15} aria-hidden="true" />
          )}
          <span>{receiptFeedback.message}</span>
        </div>
      )}

      {state.status === "success" && state.payments.length > 0 && (
        <>
          <div className="mt-5 overflow-x-auto rounded-xl border border-[#e3eaf6]">
            <table className="w-full min-w-[740px] text-left text-[12.5px]">
              <thead className="border-b border-[#e3eaf6] bg-[#f8faff] text-[11px] font-bold uppercase tracking-wide text-[#58698b]">
                <tr>
                  <th className="px-4 py-3">Transaction ID</th>
                  <th className="px-4 py-3">Gateway</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef3fb]">
                {state.payments.map((payment) => {
                  const displayDate = payment.verifiedAt ?? payment.createdAt;
                  const isPaid = payment.status === "PAID";
                  const isDownloading = downloadingPaymentId === payment.id;
                  return (
                    <tr key={payment.id} className="hover:bg-[#f9fbff]">
                      <td className="px-4 py-3 font-mono text-[11.5px] font-semibold text-navy">
                        {payment.providerReference ?? payment.id}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-ink">
                        {formatPaymentProviderLabel(payment.provider)}
                      </td>
                      <td className="px-4 py-3 font-bold text-navy">
                        {formatConsultationFee(
                          payment.amountMinorUnits,
                          payment.currency,
                        )}{" "}
                        <span className="text-[11px] font-medium text-slate-ink">
                          {payment.currency}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${STATUS_BADGE_STYLES[payment.status]}`}
                        >
                          {payment.status}
                        </span>
                        {payment.reconciliationStatus ===
                          "MANUAL_REFUND_REQUIRED" && (
                          <span className="ml-1.5 inline-flex rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            Refund Review
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-ink">
                        {new Date(displayDate).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isPaid ? (
                          <button
                            type="button"
                            disabled={downloadingPaymentId !== null}
                            onClick={() => void handleDownloadReceipt(payment)}
                            className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#d6e2f5] bg-white px-3 text-[11.5px] font-bold text-primary transition hover:border-primary/40 hover:bg-[#f4f7fc] disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {isDownloading ? (
                              <>
                                <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                                Generating…
                              </>
                            ) : (
                              <>
                                <Download size={13} aria-hidden="true" />
                                Download Receipt
                              </>
                            )}
                          </button>
                        ) : (
                          <span className="text-[11.5px] font-medium text-[#7c8ca8]">
                            Unavailable
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {state.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-[12px] text-slate-ink">
              <span>
                Page {page} of {state.totalPages} ({state.total} records)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => {
                    setReceiptFeedback(null);
                    setState({ status: "loading" });
                    setPage((p) => Math.max(1, p - 1));
                  }}
                  className="cursor-pointer rounded-lg border border-[#d6e2f5] bg-white px-3 py-1.5 font-bold text-navy disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= state.totalPages}
                  onClick={() => {
                    setReceiptFeedback(null);
                    setState({ status: "loading" });
                    setPage((p) => Math.min(state.totalPages, p + 1));
                  }}
                  className="cursor-pointer rounded-lg border border-[#d6e2f5] bg-white px-3 py-1.5 font-bold text-navy disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
