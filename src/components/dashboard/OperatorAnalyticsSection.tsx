"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  CalendarDays,
  DollarSign,
  RefreshCw,
  Star,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { formatConsultationFee } from "@/lib/doctor-directory";
import {
  fetchOperatorAnalyticsRequest,
  type OperatorAnalyticsData,
} from "@/lib/operator";

type AnalyticsLoadState =
  | { key: string; status: "success"; data: OperatorAnalyticsData }
  | { key: string; status: "error"; message: string };

export default function OperatorAnalyticsSection() {
  const { fetchWithAuth } = useAuth();
  const [fromDraft, setFromDraft] = useState("");
  const [toDraft, setToDraft] = useState("");
  const [appliedFrom, setAppliedFrom] = useState("");
  const [appliedTo, setAppliedTo] = useState("");
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  const requestKey = `${appliedFrom}:${appliedTo}:${reloadCount}`;
  const [loadState, setLoadState] = useState<AnalyticsLoadState | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const result = await fetchOperatorAnalyticsRequest(
          fetchWithAuth,
          {
            from: appliedFrom || undefined,
            to: appliedTo || undefined,
          },
          controller.signal,
        );
        if (controller.signal.aborted) {
          return;
        }
        if (!result.ok) {
          setLoadState({
            key: requestKey,
            status: "error",
            message: result.message,
          });
          return;
        }
        setLoadState({
          key: requestKey,
          status: "success",
          data: result.data,
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setLoadState({
          key: requestKey,
          status: "error",
          message: "Could not load operator analytics.",
        });
      }
    }

    void load();

    return () => {
      controller.abort();
    };
  }, [appliedFrom, appliedTo, fetchWithAuth, requestKey]);

  function handleApplyRange(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRangeError(null);
    if (fromDraft && toDraft && fromDraft > toDraft) {
      setRangeError("Start date cannot be after end date.");
      return;
    }
    setAppliedFrom(fromDraft);
    setAppliedTo(toDraft);
  }

  function handleClearRange() {
    setRangeError(null);
    setFromDraft("");
    setToDraft("");
    setAppliedFrom("");
    setAppliedTo("");
  }

  const isLoading = !loadState || loadState.key !== requestKey;

  return (
    <section className="space-y-5 rounded-2xl border border-[#e3eaf6] bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-extrabold text-navy">
            Earnings &amp; Analytics
          </h2>
          <p className="mt-0.5 text-[12.5px] text-slate-ink">
            Live MongoDB aggregations from verified payments, appointments, and
            approved reviews.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setReloadCount((c) => c + 1)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#dce6f7] bg-white px-3 py-1.5 text-[12px] font-bold text-navy transition-colors hover:bg-[#f4f7fc]"
        >
          <RefreshCw size={13} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {/* Date range filter */}
      <form
        onSubmit={handleApplyRange}
        className="flex flex-wrap items-end gap-3 rounded-xl border border-[#e8eef8] bg-[#f8faff] p-4"
      >
        <div>
          <label
            htmlFor="analytics-from"
            className="mb-1 block text-[11px] font-bold text-navy"
          >
            From date
          </label>
          <input
            id="analytics-from"
            type="date"
            value={fromDraft}
            onChange={(e) => setFromDraft(e.target.value)}
            className="min-h-[38px] rounded-lg border border-[#d6e0f0] bg-white px-3 text-[12px] text-navy outline-none focus:border-primary"
          />
        </div>
        <div>
          <label
            htmlFor="analytics-to"
            className="mb-1 block text-[11px] font-bold text-navy"
          >
            To date
          </label>
          <input
            id="analytics-to"
            type="date"
            value={toDraft}
            onChange={(e) => setToDraft(e.target.value)}
            className="min-h-[38px] rounded-lg border border-[#d6e0f0] bg-white px-3 text-[12px] text-navy outline-none focus:border-primary"
          />
        </div>
        <button
          type="submit"
          className="inline-flex min-h-[38px] items-center rounded-lg bg-primary px-4 text-[12px] font-bold text-white transition-colors hover:bg-blue-800"
        >
          Apply Range
        </button>
        {(appliedFrom || appliedTo || fromDraft || toDraft) && (
          <button
            type="button"
            onClick={handleClearRange}
            className="inline-flex min-h-[38px] items-center rounded-lg border border-[#d6e0f0] bg-white px-3.5 text-[12px] font-semibold text-navy hover:bg-[#f4f7fc]"
          >
            Clear
          </button>
        )}
        {rangeError && (
          <p role="alert" className="w-full text-[12px] font-semibold text-red-600">
            {rangeError}
          </p>
        )}
      </form>

      {isLoading ? (
        <div aria-busy="true" className="grid gap-4 sm:grid-cols-3">
          <div className="h-24 animate-pulse rounded-xl bg-[#f2f6fc]" />
          <div className="h-24 animate-pulse rounded-xl bg-[#f2f6fc]" />
          <div className="h-24 animate-pulse rounded-xl bg-[#f2f6fc]" />
        </div>
      ) : loadState.status === "error" ? (
        <div className="rounded-xl border border-[#fecaca] bg-[#fef2f2] p-5 text-center">
          <AlertCircle size={22} className="mx-auto text-red-600" aria-hidden="true" />
          <p className="mt-2 text-[13px] font-semibold text-red-700">
            {loadState.message}
          </p>
          <button
            type="button"
            onClick={() => setReloadCount((c) => c + 1)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-1.5 text-[12px] font-bold text-red-700 hover:bg-red-50"
          >
            <RefreshCw size={12} aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Summary cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#e3eaf6] bg-[#f9fbff] p-4">
              <div className="flex items-center justify-between text-[12px] font-semibold text-slate-ink">
                <span>Total Appointments</span>
                <CalendarDays size={16} className="text-teal-700" aria-hidden="true" />
              </div>
              <p className="mt-2 text-[24px] font-extrabold text-navy">
                {loadState.data.summary.totalAppointments}
              </p>
            </div>
            <div className="rounded-xl border border-[#e3eaf6] bg-[#f9fbff] p-4">
              <div className="flex items-center justify-between text-[12px] font-semibold text-slate-ink">
                <span>Paid Transactions</span>
                <DollarSign size={16} className="text-teal-700" aria-hidden="true" />
              </div>
              <p className="mt-2 text-[24px] font-extrabold text-navy">
                {loadState.data.summary.totalPaidTransactions}
              </p>
            </div>
            <div className="rounded-xl border border-[#e3eaf6] bg-[#f9fbff] p-4">
              <div className="flex items-center justify-between text-[12px] font-semibold text-slate-ink">
                <span>Average Rating</span>
                <Star size={16} className="text-amber-500" aria-hidden="true" />
              </div>
              <p className="mt-2 text-[24px] font-extrabold text-navy">
                {loadState.data.ratings.averageRating !== null
                  ? loadState.data.ratings.averageRating.toFixed(1)
                  : "No ratings"}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#64748b]">
                {loadState.data.ratings.reviewCount} approved{" "}
                {loadState.data.ratings.reviewCount === 1 ? "review" : "reviews"}
              </p>
            </div>
          </div>

          {/* Revenue by currency (never summed across mixed currencies) */}
          <div className="rounded-xl border border-[#e3eaf6] bg-white p-4">
            <h3 className="text-[14px] font-extrabold text-navy">
              Verified Revenue by Currency
            </h3>
            {loadState.data.revenueByCurrency.length === 0 ? (
              <p className="mt-2 text-[13px] text-[#58698b]">
                No verified paid transactions recorded for the selected range.
              </p>
            ) : (
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {loadState.data.revenueByCurrency.map((entry) => (
                  <div
                    key={entry.currency}
                    className="rounded-xl border border-[#dce6f7] bg-[#f4f8ff] p-3.5"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#174ca7]">
                      {entry.currency}
                    </p>
                    <p className="mt-1 text-[20px] font-extrabold text-navy">
                      {formatConsultationFee(
                        entry.totalMinorUnits,
                        entry.currency,
                      )}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-[#58698b]">
                      {entry.transactionCount}{" "}
                      {entry.transactionCount === 1
                        ? "transaction"
                        : "transactions"}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Monthly appointment volume */}
          <div className="rounded-xl border border-[#e3eaf6] bg-white p-4">
            <div className="flex items-center gap-2">
              <BarChart3 size={16} className="text-primary" aria-hidden="true" />
              <h3 className="text-[14px] font-extrabold text-navy">
                Monthly Appointment Volume
              </h3>
            </div>
            {loadState.data.monthlyAppointments.length === 0 ? (
              <p className="mt-2 text-[13px] text-[#58698b]">
                No appointment volume data for the selected range.
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {(() => {
                  const maxCount = Math.max(
                    ...loadState.data.monthlyAppointments.map((m) => m.count),
                    1,
                  );
                  return loadState.data.monthlyAppointments.map((item) => {
                    const widthPct = Math.round((item.count / maxCount) * 100);
                    return (
                      <li key={item.month} className="space-y-1">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-semibold text-navy">
                            {item.month}
                          </span>
                          <span className="font-bold text-slate-ink">
                            {item.count}
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#eef2fa]">
                          <div
                            className="h-full rounded-full bg-teal-600 transition-all"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </li>
                    );
                  });
                })()}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
