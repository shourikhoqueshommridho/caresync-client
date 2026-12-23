"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { formatConsultationFee } from "@/lib/doctor-directory";
import {
  fetchPaymentStatusByTranIdRequest,
  formatPaymentProviderLabel,
  type PaymentStatusResponseData,
} from "@/lib/payments";
import { routes } from "@/lib/routes";

type ResultState =
  | { status: "loading" }
  | { status: "loaded"; data: PaymentStatusResponseData }
  | { status: "error"; message: string };

function PaymentResultContent() {
  const searchParams = useSearchParams();
  const tranId = searchParams.get("tranId")?.trim() ?? "";
  const returnStatusHint = searchParams.get("status")?.trim() ?? "";
  const {
    fetchWithAuth,
    isInitializing,
    isAuthenticated,
    refreshSession,
    sessionRestoreError,
  } = useAuth();
  const [reloadTick, setReloadTick] = useState(0);
  const [isRetryingSession, setIsRetryingSession] = useState(false);
  const [state, setState] = useState<ResultState>({ status: "loading" });

  // Build return URL preserving query params (status is never trusted as proof of payment).
  const returnParams = new URLSearchParams();
  if (returnStatusHint) {
    returnParams.set("status", returnStatusHint);
  }
  if (tranId) {
    returnParams.set("tranId", tranId);
  }
  const currentResultPath = returnParams.toString()
    ? `${routes.paymentResult}?${returnParams.toString()}`
    : routes.paymentResult;
  const loginWithNextHref = `${routes.login}?next=${encodeURIComponent(currentResultPath)}`;

  useEffect(() => {
    if (isInitializing) {
      return;
    }

    if (!isAuthenticated) {
      return;
    }

    if (!tranId) {
      return;
    }

    const controller = new AbortController();

    async function verifyFromServer() {
      try {
        const result = await fetchPaymentStatusByTranIdRequest(
          fetchWithAuth,
          tranId,
          controller.signal,
        );
        if (controller.signal.aborted) return;

        if (!result.ok) {
          setState({ status: "error", message: result.message });
          return;
        }
        setState({ status: "loaded", data: result.data });
      } catch (error) {
        if (
          controller.signal.aborted ||
          (error instanceof DOMException && error.name === "AbortError")
        ) {
          return;
        }
        setState({
          status: "error",
          message: "Could not verify payment status with the server.",
        });
      }
    }

    void verifyFromServer();
    return () => controller.abort();
  }, [fetchWithAuth, isAuthenticated, isInitializing, reloadTick, tranId]);

  if (isInitializing || isRetryingSession) {
    return (
      <div className="text-center">
        <Loader2
          size={36}
          className="mx-auto animate-spin text-primary"
          aria-hidden="true"
        />
        <h1 className="mt-4 text-[20px] font-extrabold text-navy">
          Verifying Session…
        </h1>
      </div>
    );
  }

  if (!isAuthenticated && sessionRestoreError) {
    return (
      <div className="text-center">
        <AlertCircle
          size={36}
          className="mx-auto text-red-600"
          aria-hidden="true"
        />
        <h1 className="mt-4 text-[22px] font-extrabold text-navy">
          Unable to Verify Session
        </h1>
        <p className="mt-2 text-[14px] text-slate-ink">{sessionRestoreError}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setIsRetryingSession(true);
              void refreshSession().finally(() => {
                setIsRetryingSession(false);
              });
            }}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-primary px-5 text-[14px] font-bold text-white hover:bg-blue-800"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Retry
          </button>
          <Link
            href={loginWithNextHref}
            className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[#d6e0f0] bg-white px-5 text-[14px] font-bold text-navy hover:bg-[#f4f7fc]"
          >
            Log In
          </Link>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="text-center">
        <AlertCircle
          size={36}
          className="mx-auto text-amber-600"
          aria-hidden="true"
        />
        <h1 className="mt-4 text-[22px] font-extrabold text-navy">
          Sign In to View Payment Status
        </h1>
        <p className="mt-2 text-[14px] text-slate-ink">
          For your security, CareSync only displays verified payment status to
          the authenticated account owner.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href={loginWithNextHref}
            className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-primary px-5 text-[14px] font-bold text-white hover:bg-blue-800"
          >
            Log In
          </Link>
        </div>
      </div>
    );
  }

  if (!tranId) {
    return (
      <div className="text-center">
        <AlertCircle
          size={36}
          className="mx-auto text-amber-600"
          aria-hidden="true"
        />
        <h1 className="mt-4 text-[22px] font-extrabold text-navy">
          Missing Transaction Reference
        </h1>
        <p className="mt-2 text-[14px] text-slate-ink">
          Check your Patient Dashboard for your latest payment and appointment
          statuses.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href={routes.patientDashboard}
            className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-primary px-5 text-[14px] font-bold text-white hover:bg-blue-800"
          >
            Go to Patient Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (state.status === "loading") {
    return (
      <div className="text-center">
        <Loader2
          size={36}
          className="mx-auto animate-spin text-primary"
          aria-hidden="true"
        />
        <h1 className="mt-4 text-[20px] font-extrabold text-navy">
          Verifying Payment Status
        </h1>
        <p className="mt-1.5 text-[14px] text-slate-ink">
          Confirming authoritative transaction status with the CareSync server…
        </p>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="text-center">
        <AlertCircle
          size={36}
          className="mx-auto text-red-600"
          aria-hidden="true"
        />
        <h1 className="mt-4 text-[22px] font-extrabold text-navy">
          Unable to Verify Payment
        </h1>
        <p className="mt-2 text-[14px] text-slate-ink">{state.message}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setState({ status: "loading" });
              setReloadTick((t) => t + 1);
            }}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-primary px-5 text-[14px] font-bold text-white hover:bg-blue-800"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Retry
          </button>
          <Link
            href={routes.patientDashboard}
            className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[#d6e0f0] bg-white px-5 text-[14px] font-bold text-navy hover:bg-[#f4f7fc]"
          >
            Patient Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const { payment, appointmentStatus } = state.data;
  const isPaid = payment.status === "PAID";
  const isCancelled = payment.status === "CANCELLED";
  const isFailed = payment.status === "FAILED";

  return (
    <div>
      <div className="text-center">
        {isPaid ? (
          <CheckCircle2
            size={44}
            className="mx-auto text-emerald-600"
            aria-hidden="true"
          />
        ) : isCancelled ? (
          <Ban size={44} className="mx-auto text-slate-500" aria-hidden="true" />
        ) : isFailed ? (
          <AlertCircle
            size={44}
            className="mx-auto text-red-600"
            aria-hidden="true"
          />
        ) : (
          <Clock
            size={44}
            className="mx-auto text-amber-600"
            aria-hidden="true"
          />
        )}

        <h1 className="mt-4 text-[24px] font-extrabold text-navy">
          {isPaid
            ? "Payment Verified & Confirmed"
            : isCancelled
              ? "Payment Cancelled"
              : isFailed
                ? "Payment Failed"
                : "Payment Pending Verification"}
        </h1>
        <p className="mt-1.5 text-[14px] text-slate-ink">
          {isPaid
            ? "Your consultation payment has been verified by the server and your appointment is updated."
            : isCancelled
              ? "No funds were confirmed. You can retry payment from your Patient Dashboard while the reservation is active."
              : isFailed
                ? "This payment attempt did not succeed. Your appointment remains unpaid."
                : "We are still awaiting server-side confirmation from SSLCommerz."}
        </p>
      </div>

      <dl className="mt-6 divide-y divide-[#eaf0fa] rounded-xl border border-[#e3eaf6] bg-[#f9fbff] px-4 text-[13px]">
        <div className="flex items-center justify-between gap-2 py-3">
          <dt className="font-medium text-[#58698b]">Transaction ID</dt>
          <dd className="font-mono text-[12px] font-bold text-navy">
            {payment.providerReference ?? payment.id}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2 py-3">
          <dt className="font-medium text-[#58698b]">Gateway</dt>
          <dd className="font-bold text-navy">
            {formatPaymentProviderLabel(payment.provider)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2 py-3">
          <dt className="font-medium text-[#58698b]">Amount</dt>
          <dd className="font-extrabold text-navy">
            {formatConsultationFee(payment.amountMinorUnits, payment.currency)}{" "}
            ({payment.currency})
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2 py-3">
          <dt className="font-medium text-[#58698b]">Payment Status</dt>
          <dd className="font-bold text-navy">{payment.status}</dd>
        </div>
        {appointmentStatus && (
          <div className="flex items-center justify-between gap-2 py-3">
            <dt className="font-medium text-[#58698b]">Appointment Status</dt>
            <dd className="font-bold text-navy">{appointmentStatus}</dd>
          </div>
        )}
        {payment.verifiedAt && (
          <div className="flex items-center justify-between gap-2 py-3">
            <dt className="font-medium text-[#58698b]">Verified At</dt>
            <dd className="font-medium text-navy">
              {new Date(payment.verifiedAt).toLocaleString()}
            </dd>
          </div>
        )}
      </dl>

      {payment.reconciliationStatus === "MANUAL_REFUND_REQUIRED" && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12px] text-amber-900"
        >
          Your payment was received, but the appointment reservation was no
          longer eligible for automatic confirmation. Our support team has
          flagged this transaction for manual refund reconciliation.
        </div>
      )}

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href={routes.patientDashboard}
          className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-primary px-5 text-[14px] font-bold text-white hover:bg-blue-800"
        >
          Go to Patient Dashboard
        </Link>
        <Link
          href={routes.specialistSearch}
          className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[#d6e0f0] bg-white px-5 text-[14px] font-bold text-navy hover:bg-[#f4f7fc]"
        >
          Find Specialists
        </Link>
      </div>
    </div>
  );
}

export default function PaymentResultPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4f8ff] px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-[#dce6f7] bg-white p-7 shadow-[0_20px_50px_-28px_rgba(9,30,92,0.35)] sm:p-8">
        <Suspense
          fallback={
            <div className="text-center">
              <Loader2
                size={36}
                className="mx-auto animate-spin text-primary"
                aria-hidden="true"
              />
              <h1 className="mt-4 text-[20px] font-extrabold text-navy">
                Loading Payment Status…
              </h1>
            </div>
          }
        >
          <PaymentResultContent />
        </Suspense>
      </div>
    </main>
  );
}
