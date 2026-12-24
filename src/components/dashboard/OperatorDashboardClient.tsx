"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  BarChart3,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  LayoutDashboard,
  Lock,
  RefreshCw,
  ShieldAlert,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { formatConsultationFee } from "@/lib/doctor-directory";
import {
  fetchOperatorAnalyticsRequest,
  fetchOperatorSlotsRequest,
  type OperatorAnalyticsData,
} from "@/lib/operator";
import DashboardShell, { type DashboardNavItem } from "./DashboardShell";
import OperatorAnalyticsSection from "./OperatorAnalyticsSection";
import OperatorAppointmentsSection from "./OperatorAppointmentsSection";
import OperatorDepartmentSection from "./OperatorDepartmentSection";
import OperatorProfessionalProfileSection from "./OperatorProfessionalProfileSection";
import OperatorProfileAvatarSection from "./OperatorProfileAvatarSection";
import OperatorSlotsSection from "./OperatorSlotsSection";

type OperatorSection =
  | "overview"
  | "slots"
  | "appointments"
  | "earnings"
  | "profile"
  | "professionalProfile";

interface OverviewMetricsState {
  key: string;
  analytics: OperatorAnalyticsData | null;
  activeSlotCount: number | null;
  error: string | null;
}

export default function OperatorDashboardClient() {
  const { user, fetchWithAuth, refreshCurrentUser } = useAuth();
  const [section, setSection] = useState<OperatorSection>("overview");
  const [isSyncingStatus, setIsSyncingStatus] = useState(false);
  const [overviewReload, setOverviewReload] = useState(0);

  // Always verify the operator's approval status against MongoDB via /api/auth/me
  // when entering the dashboard so stale client state is never trusted.
  const syncApprovalStatus = useCallback(async () => {
    setIsSyncingStatus(true);
    try {
      await refreshCurrentUser();
    } finally {
      setIsSyncingStatus(false);
    }
  }, [refreshCurrentUser]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (!active) return;
      await syncApprovalStatus();
    };
    void run();
    return () => {
      active = false;
    };
  }, [syncApprovalStatus]);

  const approvalStatus = user?.operatorApprovalStatus ?? "PENDING";
  const isApproved = approvalStatus === "APPROVED";
  const isRejected = approvalStatus === "REJECTED";

  const overviewKey = `${user?.id ?? "none"}:${approvalStatus}:${overviewReload}`;
  const [overviewState, setOverviewState] =
    useState<OverviewMetricsState | null>(null);

  useEffect(() => {
    if (!isApproved || section !== "overview") {
      return;
    }

    const controller = new AbortController();

    async function loadOverview() {
      try {
        const [analyticsRes, slotsRes] = await Promise.all([
          fetchOperatorAnalyticsRequest(fetchWithAuth, {}, controller.signal),
          fetchOperatorSlotsRequest(
            fetchWithAuth,
            { status: "AVAILABLE", page: 1, limit: 1 },
            controller.signal,
          ),
        ]);

        if (controller.signal.aborted) {
          return;
        }

        setOverviewState({
          key: overviewKey,
          analytics: analyticsRes.ok ? analyticsRes.data : null,
          activeSlotCount: slotsRes.ok ? slotsRes.data.pagination.total : null,
          error:
            !analyticsRes.ok && !slotsRes.ok
              ? analyticsRes.message
              : !analyticsRes.ok
                ? analyticsRes.message
                : !slotsRes.ok
                  ? slotsRes.message
                  : null,
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setOverviewState({
          key: overviewKey,
          analytics: null,
          activeSlotCount: null,
          error: "Could not load overview metrics from the server.",
        });
      }
    }

    void loadOverview();

    return () => {
      controller.abort();
    };
  }, [fetchWithAuth, isApproved, overviewKey, section]);

  const navItems: readonly DashboardNavItem<OperatorSection>[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    {
      id: "slots",
      label: "Schedule & Slots",
      icon: CalendarClock,
      badge: isApproved ? undefined : "Locked",
      disabled: !isApproved,
    },
    {
      id: "appointments",
      label: "Appointments & Queue",
      icon: ClipboardList,
      badge: isApproved ? undefined : "Locked",
      disabled: !isApproved,
    },
    {
      id: "earnings",
      label: "Earnings & Analytics",
      icon: BarChart3,
      badge: isApproved ? undefined : "Locked",
      disabled: !isApproved,
    },
    { id: "profile", label: "Operator Profile", icon: UserRound },
    { id: "professionalProfile", label: "Professional Profile", icon: BadgeCheck },
  ];

  const badgeLabel = isApproved
    ? "OPERATOR · APPROVED"
    : isRejected
      ? "OPERATOR · REJECTED"
      : "OPERATOR · PENDING";

  const badgeClass = isApproved
    ? "bg-emerald-50 text-emerald-700"
    : isRejected
      ? "bg-[#fff1f3] text-[#98263d]"
      : "bg-amber-50 text-amber-800";

  function renderRestrictedNotice(featureName: string) {
    return (
      <div
        className={`mt-5 rounded-xl border p-5 ${
          isRejected
            ? "border-[#f1b8c2] bg-[#fff1f3] text-[#98263d]"
            : "border-amber-200 bg-amber-50 text-amber-950"
        }`}
      >
        <div className="flex items-start gap-3">
          <Lock
            size={19}
            className={`mt-0.5 shrink-0 ${
              isRejected ? "text-[#c93855]" : "text-amber-700"
            }`}
            aria-hidden="true"
          />
          <div>
            <p className="text-[14px] font-extrabold">
              {featureName} requires administrator approval
            </p>
            <p className="mt-1 text-[12.5px] leading-relaxed">
              {isRejected
                ? "Your operator account was rejected by an administrator. Protected operator operations remain disabled."
                : "Your operator account is currently PENDING verification. Once an admin approves your account, this section will unlock."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const currentOverview =
    overviewState && overviewState.key === overviewKey ? overviewState : null;
  const analytics = currentOverview?.analytics ?? null;
  const primaryRevenue = analytics?.revenueByCurrency[0] ?? null;

  const revenueValue = !isApproved
    ? "—"
    : !currentOverview
      ? "…"
      : analytics === null
        ? "—"
        : primaryRevenue
          ? formatConsultationFee(
              primaryRevenue.totalMinorUnits,
              primaryRevenue.currency,
            )
          : "$0";

  const revenueHint = !isApproved
    ? isRejected
      ? "Blocked (account rejected)"
      : "Locked until approved"
    : !currentOverview
      ? "Loading verified revenue…"
      : analytics === null
        ? "Unavailable"
        : analytics.revenueByCurrency.length > 1
          ? `+${analytics.revenueByCurrency.length - 1} more currency — see Analytics`
          : `${analytics.summary.totalPaidTransactions} paid transactions`;

  const appointmentsValue = !isApproved
    ? "—"
    : !currentOverview
      ? "…"
      : analytics === null
        ? "—"
        : String(analytics.summary.totalAppointments);

  const ratingValue = !isApproved
    ? "—"
    : !currentOverview
      ? "…"
      : analytics === null
        ? "—"
        : analytics.ratings.averageRating !== null
          ? analytics.ratings.averageRating.toFixed(1)
          : "N/A";

  const activeSlotsValue = !isApproved
    ? "—"
    : !currentOverview
      ? "…"
      : currentOverview.activeSlotCount === null
        ? "—"
        : String(currentOverview.activeSlotCount);

  return (
    <DashboardShell
      portalLabel="Operator Portal"
      pageTitle={
        section === "overview"
          ? "Operator Dashboard"
          : (navItems.find((item) => item.id === section)?.label ??
            "Operator Dashboard")
      }
      pageSubtitle="Manage schedules, patient queues, appointments, and earnings"
      roleBadgeLabel={badgeLabel}
      roleBadgeClassName={badgeClass}
      sidebarAccentClassName="bg-gradient-to-b from-[#0b2a4a] to-[#081f38]"
      activeItemClassName="bg-teal-600 text-white shadow-sm"
      navItems={navItems}
      activeSection={section}
      onSelectSection={setSection}
      headerAction={
        <button
          type="button"
          onClick={() => {
            void syncApprovalStatus();
            if (isApproved && section === "overview") {
              setOverviewReload((c) => c + 1);
            }
          }}
          disabled={isSyncingStatus}
          title="Refresh approval status from server"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#dce6f7] bg-white px-3 py-1.5 text-[12px] font-bold text-navy transition-colors hover:bg-[#f4f7fc] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            size={13}
            className={isSyncingStatus ? "animate-spin text-primary" : undefined}
            aria-hidden="true"
          />
          <span className="hidden sm:inline">
            {isSyncingStatus ? "Syncing…" : "Refresh status"}
          </span>
        </button>
      }
    >
      {/* Approval status banner */}
      {!isApproved && (
        <div
          role="alert"
          className={`mb-6 flex items-start gap-3 rounded-2xl border p-4 sm:p-5 ${
            isRejected
              ? "border-[#f1b8c2] bg-[#fff1f3] text-[#98263d]"
              : "border-amber-300 bg-amber-50 text-amber-950"
          }`}
        >
          {isRejected ? (
            <ShieldAlert size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle
              size={20}
              className="mt-0.5 shrink-0 text-amber-700"
              aria-hidden="true"
            />
          )}
          <div>
            <h2 className="text-[14px] font-extrabold">
              {isRejected
                ? "Operator account rejected"
                : "Your operator account is pending admin approval"}
            </h2>
            <p className="mt-1 text-[12.5px] leading-relaxed">
              {isRejected
                ? "An administrator has rejected this operator account. You cannot manage schedules, slots, appointments, patient queues, or earnings."
                : "You can review your profile now, while Schedule & Available Slots, Appointment Management, Patient Queue, and Earnings & Analytics remain locked until an administrator approves your account."}
            </p>
          </div>
        </div>
      )}

      {isApproved && (
        <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[12.5px] font-medium text-emerald-900">
          <CheckCircle2
            size={18}
            className="mt-0.5 shrink-0 text-emerald-600"
            aria-hidden="true"
          />
          <p>
            <strong className="font-bold">Verified operator (APPROVED):</strong>{" "}
            Connected to live schedule, appointment, and analytics APIs.
          </p>
        </div>
      )}

      {section === "overview" && (
        <div className="space-y-6">
          {isApproved && currentOverview?.error && (
            <div
              role="alert"
              className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-2.5 text-[12px] font-medium text-red-700"
            >
              Some overview metrics could not be loaded: {currentOverview.error}
            </div>
          )}

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "Verified Revenue",
                value: revenueValue,
                hint: revenueHint,
                icon: DollarSign,
              },
              {
                label: "Total Appointments",
                value: appointmentsValue,
                hint: !isApproved
                  ? isRejected
                    ? "Blocked (account rejected)"
                    : "Locked until approved"
                  : analytics
                    ? `${analytics.monthlyAppointments.length} active month(s)`
                    : currentOverview
                      ? "Unavailable"
                      : "Loading…",
                icon: CalendarDays,
              },
              {
                label: "Average Rating",
                value: ratingValue,
                hint: !isApproved
                  ? isRejected
                    ? "Blocked (account rejected)"
                    : "Locked until approved"
                  : analytics
                    ? `${analytics.ratings.reviewCount} approved review(s)`
                    : currentOverview
                      ? "Unavailable"
                      : "Loading…",
                icon: BarChart3,
              },
              {
                label: "Available Slots",
                value: activeSlotsValue,
                hint: !isApproved
                  ? isRejected
                    ? "Blocked (account rejected)"
                    : "Locked until approved"
                  : currentOverview?.activeSlotCount !== null &&
                      currentOverview?.activeSlotCount !== undefined
                    ? "Currently open for booking"
                    : currentOverview
                      ? "Unavailable"
                      : "Loading…",
                icon: CalendarClock,
              },
            ].map(({ label, value, hint, icon: Icon }) => (
              <div
                key={label}
                className="rounded-2xl border border-[#e3eaf6] bg-white p-5 shadow-[0_8px_24px_-18px_rgba(9,30,92,0.28)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[12px] font-semibold text-slate-ink">
                      {label}
                    </p>
                    <p className="mt-1.5 text-[26px] font-extrabold leading-none text-navy">
                      {value}
                    </p>
                  </div>
                  <span className="flex size-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Icon size={18} aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-[11px] font-medium text-[#64748b]">
                  {hint}
                </p>
              </div>
            ))}
          </section>

          {!isApproved ? (
            <section className="rounded-2xl border border-[#e3eaf6] bg-white p-6">
              <h2 className="text-[16px] font-extrabold text-navy">
                Today&apos;s Patient Queue
              </h2>
              {renderRestrictedNotice("Patient queue management")}
            </section>
          ) : (
            <OperatorAppointmentsSection
              title="Recent Appointments & Queue"
              limit={5}
              hideFilters
            />
          )}
        </div>
      )}

      {section === "slots" &&
        (!isApproved ? (
          <section className="rounded-2xl border border-[#e3eaf6] bg-white p-6">
            <h2 className="text-[17px] font-extrabold text-navy">
              Schedule &amp; Available Slots
            </h2>
            {renderRestrictedNotice("Schedule & slot management")}
          </section>
        ) : (
          <OperatorSlotsSection />
        ))}

      {section === "appointments" &&
        (!isApproved ? (
          <section className="rounded-2xl border border-[#e3eaf6] bg-white p-6">
            <h2 className="text-[17px] font-extrabold text-navy">
              Appointments &amp; Patient Queue
            </h2>
            {renderRestrictedNotice("Appointment management")}
          </section>
        ) : (
          <OperatorAppointmentsSection />
        ))}

      {section === "earnings" &&
        (!isApproved ? (
          <section className="rounded-2xl border border-[#e3eaf6] bg-white p-6">
            <h2 className="text-[17px] font-extrabold text-navy">
              Earnings &amp; Analytics
            </h2>
            {renderRestrictedNotice("Earnings & analytics")}
          </section>
        ) : (
          <OperatorAnalyticsSection />
        ))}

      {section === "profile" && (
        <section className="rounded-2xl border border-[#e3eaf6] bg-white p-6">
          <h2 className="text-[17px] font-extrabold text-navy">
            Operator Profile
          </h2>
          <p className="mt-1 text-[13px] text-slate-ink">
            Verified account details loaded from your live CareSync
            authentication session.
          </p>
          <div className="mt-5">
            <OperatorProfileAvatarSection isApproved={isApproved} />
          </div>
          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-ink">
                Full Name
              </dt>
              <dd className="mt-1 text-[14px] font-bold text-navy">
                {user?.name ?? "—"}
              </dd>
            </div>
            <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-ink">
                Email Address
              </dt>
              <dd className="mt-1 text-[14px] font-bold text-navy">
                {user?.email ?? "—"}
              </dd>
            </div>
            <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-ink">
                Role
              </dt>
              <dd className="mt-1 text-[14px] font-bold text-navy">
                {user?.role ?? "—"}
              </dd>
            </div>
            <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-ink">
                Approval Status
              </dt>
              <dd className="mt-1 text-[14px] font-bold text-navy">
                {approvalStatus}
              </dd>
            </div>
            <OperatorDepartmentSection />
          </dl>
        </section>
      )}

      {section === "professionalProfile" && (
        <OperatorProfessionalProfileSection />
      )}
    </DashboardShell>
  );
}
