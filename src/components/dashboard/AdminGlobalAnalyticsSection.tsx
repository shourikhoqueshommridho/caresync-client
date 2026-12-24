"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  RefreshCw,
} from "lucide-react";
import type { AuthFetchFn } from "@/lib/admin";
import {
  fetchAdminGlobalAnalyticsRequest,
  type GlobalAnalyticsData,
} from "@/lib/admin-analytics";
import {
  downloadAnalyticsCsv,
  downloadAnalyticsPdf,
} from "@/lib/admin-export";
import { formatConsultationFee } from "@/lib/doctor-directory";

interface AdminGlobalAnalyticsSectionProps {
  fetchWithAuth: AuthFetchFn;
}

export default function AdminGlobalAnalyticsSection({
  fetchWithAuth,
}: AdminGlobalAnalyticsSectionProps) {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  const [data, setData] = useState<GlobalAnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [exportFeedback, setExportFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const result = await fetchAdminGlobalAnalyticsRequest(
          fetchWithAuth,
          {
            ...(fromDate ? { from: fromDate } : {}),
            ...(toDate ? { to: toDate } : {}),
          },
          controller.signal,
        );
        if (controller.signal.aborted) return;

        if (!result.ok) {
          setData(null);
          setErrorMessage(result.message);
          return;
        }
        setData(result.data);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setData(null);
        setErrorMessage("Could not load global analytics from the server.");
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [fetchWithAuth, fromDate, toDate, reloadTick]);

  function handleExportCsv() {
    if (!data) return;
    try {
      downloadAnalyticsCsv(data);
      setExportFeedback({ type: "success", message: "Global analytics CSV downloaded." });
    } catch {
      setExportFeedback({ type: "error", message: "Could not generate analytics CSV." });
    }
  }

  function handleExportPdf() {
    if (!data) return;
    try {
      downloadAnalyticsPdf(data);
      setExportFeedback({ type: "success", message: "Global analytics PDF downloaded." });
    } catch {
      setExportFeedback({ type: "error", message: "Could not generate analytics PDF." });
    }
  }

  const maxDeptCount = Math.max(
    ...(data?.departmentAppointments.map((d) => d.totalAppointments) ?? [0]),
    1,
  );
  const maxTrendCount = Math.max(
    ...(data?.appointmentTrends.map((t) => t.total) ?? [0]),
    1,
  );
  const maxPaymentStatusCount = Math.max(
    ...(data?.paymentStatusDistribution.map((p) => p.count) ?? [0]),
    1,
  );

  return (
    <section className="space-y-6 rounded-2xl border border-[#e3eaf6] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-extrabold text-navy">Global Platform Analytics</h2>
          <p className="mt-1 text-[13px] text-slate-ink">
            Authoritative MongoDB aggregations across users, operators, appointments, and verified PAID revenue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!data || isLoading}
            onClick={handleExportCsv}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#dce6f7] bg-white px-3 py-2 text-[12px] font-bold text-navy hover:bg-[#f4f7fc] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileSpreadsheet size={14} aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            disabled={!data || isLoading}
            onClick={handleExportPdf}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#cfe0ff] bg-[#eef4ff] px-3 py-2 text-[12px] font-bold text-primary hover:bg-[#dce8ff] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileText size={14} aria-hidden="true" />
            Export PDF
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={() => setReloadTick((t) => t + 1)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#dce6f7] bg-white px-3 py-2 text-[12px] font-bold text-navy hover:bg-[#f4f7fc] disabled:opacity-60"
          >
            <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {/* Date Range Filters */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-3.5">
        <div>
          <label htmlFor="analytics-from" className="mb-1 block text-[11px] font-bold text-navy">
            From Date
          </label>
          <input
            id="analytics-from"
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="min-h-[36px] rounded-lg border border-[#d6e0f0] bg-white px-2.5 text-[12px] text-navy outline-none focus:border-primary"
          />
        </div>
        <div>
          <label htmlFor="analytics-to" className="mb-1 block text-[11px] font-bold text-navy">
            To Date
          </label>
          <input
            id="analytics-to"
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="min-h-[36px] rounded-lg border border-[#d6e0f0] bg-white px-2.5 text-[12px] text-navy outline-none focus:border-primary"
          />
        </div>
        {(fromDate || toDate) && (
          <button
            type="button"
            onClick={() => {
              setFromDate("");
              setToDate("");
            }}
            className="min-h-[36px] cursor-pointer rounded-lg border border-[#d6e0f0] bg-white px-3 text-[12px] font-semibold text-navy hover:bg-[#f4f7fc]"
          >
            Clear Range
          </button>
        )}
      </div>

      {exportFeedback && (
        <div
          role={exportFeedback.type === "error" ? "alert" : "status"}
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-[12.5px] font-medium ${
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

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] py-14 text-[13px] font-medium text-slate-ink">
          <Loader2 size={18} className="animate-spin text-primary" aria-hidden="true" />
          Computing global analytics…
        </div>
      ) : errorMessage ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f1b8c2] bg-[#fff1f3] px-4 py-4 text-[13px] text-[#98263d]"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle size={17} aria-hidden="true" />
            {errorMessage}
          </span>
          <button
            type="button"
            onClick={() => setReloadTick((t) => t + 1)}
            className="cursor-pointer rounded-lg border border-[#e7a1af] bg-white px-3 py-1.5 text-[12px] font-bold text-[#98263d]"
          >
            Retry
          </button>
        </div>
      ) : !data ? (
        <div className="rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] py-12 text-center text-[13px] text-slate-ink">
          <BarChart3 size={28} className="mx-auto text-[#7c94bd]" aria-hidden="true" />
          <p className="mt-2 font-bold text-navy">No analytics data available</p>
        </div>
      ) : (
        <>
          {/* Summary KPI Grid */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Total Registered Users", value: data.users.totalUsers, sub: `${data.users.totalPatients} patients · ${data.users.totalOperators} operators` },
              { label: "Operator Verifications", value: data.users.pendingOperators, sub: `${data.users.approvedOperators} approved · ${data.users.rejectedOperators} rejected` },
              { label: "Total Appointments", value: data.appointments.totalAppointments, sub: `${data.appointments.confirmed} confirmed · ${data.appointments.completed} completed · ${data.appointments.cancelled} cancelled` },
              { label: "Payment Alerts", value: data.pendingPayments + data.failedPayments, sub: `${data.pendingPayments} pending · ${data.failedPayments} failed` },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4"
              >
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#58698b]">
                  {card.label}
                </p>
                <p className="mt-1.5 text-[24px] font-extrabold text-navy">{card.value}</p>
                <p className="mt-1 text-[11px] font-medium text-slate-ink">{card.sub}</p>
              </div>
            ))}
          </div>

          {/* Verified Revenue by Currency (Never mix or relabel historical USD) */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.revenueByCurrency.length > 0 ? (
              data.revenueByCurrency.map((row) => (
                <div
                  key={row.currency}
                  className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-800">
                    Verified Paid Revenue ({row.currency})
                  </p>
                  <p className="mt-1 text-[22px] font-extrabold text-emerald-900">
                    {formatConsultationFee(row.totalMinorUnits, row.currency)}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-emerald-800">
                    {row.transactionCount} verified {row.transactionCount === 1 ? "payment" : "payments"} (strictly PAID)
                  </p>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#58698b]">
                  Verified Paid Revenue (BDT)
                </p>
                <p className="mt-1 text-[22px] font-extrabold text-navy">
                  {formatConsultationFee(0, "BDT")}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-ink">
                  No verified PAID payments in selected range
                </p>
              </div>
            )}
          </div>

          {/* Charts Grid */}
          <div className="grid gap-5 lg:grid-cols-2">
            {/* Department-wise Appointments */}
            <div className="rounded-xl border border-[#e3eaf6] p-4">
              <h3 className="text-[14px] font-extrabold text-navy">
                Department-wise Appointments
              </h3>
              {data.departmentAppointments.length === 0 ? (
                <p className="mt-4 text-[12px] text-slate-ink">
                  No appointments in the selected date range.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {data.departmentAppointments.map((dept) => {
                    const widthPct = Math.max(
                      Math.round((dept.totalAppointments / maxDeptCount) * 100),
                      4,
                    );
                    return (
                      <div key={dept.departmentSlug}>
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-bold text-navy">{dept.departmentName}</span>
                          <span className="text-[#58698b]">
                            {dept.totalAppointments} total ({dept.completedAppointments} completed)
                          </span>
                        </div>
                        <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-[#eef3fb]">
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Payment Status Distribution */}
            <div className="rounded-xl border border-[#e3eaf6] p-4">
              <h3 className="text-[14px] font-extrabold text-navy">
                Payment Status Distribution
              </h3>
              <div className="mt-4 space-y-3">
                {data.paymentStatusDistribution.map((row) => {
                  const widthPct =
                    row.count > 0
                      ? Math.max(Math.round((row.count / maxPaymentStatusCount) * 100), 4)
                      : 0;
                  const barColor =
                    row.status === "PAID"
                      ? "bg-emerald-500"
                      : row.status === "FAILED" || row.status === "CANCELLED"
                        ? "bg-rose-500"
                        : row.status === "REFUNDED"
                          ? "bg-indigo-500"
                          : "bg-amber-400";
                  return (
                    <div key={row.status}>
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-bold text-navy">{row.status}</span>
                        <span className="text-[#58698b]">
                          {row.count} payment{row.count === 1 ? "" : "s"}
                        </span>
                      </div>
                      <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-[#eef3fb]">
                        <div
                          className={`h-full rounded-full ${barColor} transition-all`}
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Appointment Trends Over Time */}
            <div className="rounded-xl border border-[#e3eaf6] p-4">
              <h3 className="text-[14px] font-extrabold text-navy">
                Appointment Trends Over Time
              </h3>
              {data.appointmentTrends.length === 0 ? (
                <p className="mt-4 text-[12px] text-slate-ink">
                  No appointment trend data in the selected range.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {data.appointmentTrends.map((trend) => {
                    const widthPct = Math.max(
                      Math.round((trend.total / maxTrendCount) * 100),
                      4,
                    );
                    return (
                      <div key={trend.month}>
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-mono font-bold text-navy">{trend.month}</span>
                          <span className="text-[#58698b]">
                            {trend.total} total · {trend.completed} done · {trend.cancelled} canc.
                          </span>
                        </div>
                        <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-[#eef3fb]">
                          <div
                            className="h-full rounded-full bg-teal-600 transition-all"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Monthly Verified Revenue */}
            <div className="rounded-xl border border-[#e3eaf6] p-4">
              <h3 className="text-[14px] font-extrabold text-navy">
                Monthly Revenue (Verified PAID Only)
              </h3>
              {data.monthlyRevenue.length === 0 ? (
                <p className="mt-4 text-[12px] text-slate-ink">
                  No verified PAID revenue recorded in the selected range.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-[12px]">
                    <thead className="border-b border-[#e3eaf6] text-[10.5px] font-bold uppercase text-[#58698b]">
                      <tr>
                        <th className="py-1.5 pr-2">Month</th>
                        <th className="py-1.5 pr-2">Currency</th>
                        <th className="py-1.5 pr-2">Verified Revenue</th>
                        <th className="py-1.5 text-right">Paid Count</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f2f6fc]">
                      {data.monthlyRevenue.map((rev) => (
                        <tr key={`${rev.month}-${rev.currency}`}>
                          <td className="py-1.5 pr-2 font-mono font-bold text-navy">
                            {rev.month}
                          </td>
                          <td className="py-1.5 pr-2 font-semibold text-slate-ink">
                            {rev.currency}
                          </td>
                          <td className="py-1.5 pr-2 font-bold text-emerald-800">
                            {formatConsultationFee(rev.totalMinorUnits, rev.currency)}
                          </td>
                          <td className="py-1.5 text-right text-slate-ink">
                            {rev.transactionCount}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <p className="flex items-center gap-1.5 text-[11px] text-[#64748b]">
            <Download size={12} aria-hidden="true" />
            Historical currencies (such as USD) are preserved separately and never relabeled as BDT. Report generated at{" "}
            {new Date(data.generatedAt).toLocaleString()}.
          </p>
        </>
      )}
    </section>
  );
}
