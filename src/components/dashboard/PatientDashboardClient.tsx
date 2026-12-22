"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  LayoutDashboard,
  RefreshCw,
  Search,
  Sparkles,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { fetchPatientAppointmentsRequest } from "@/lib/patient";
import { getMyProfileRequest, type SelfProfile } from "@/lib/profile";
import { routes } from "@/lib/routes";
import DashboardShell, { type DashboardNavItem } from "./DashboardShell";
import OperatorProfileAvatarSection from "./OperatorProfileAvatarSection";
import PatientAppointmentsSection from "./PatientAppointmentsSection";
import PatientPaymentsSection from "./PatientPaymentsSection";

type PatientSection =
  | "overview"
  | "appointments"
  | "records"
  | "payments"
  | "profile";

interface OverviewStatsState {
  key: string;
  totalAppointments: number | null;
  pendingPayment: number | null;
  confirmed: number | null;
  completed: number | null;
  error: string | null;
}

interface ProfileLoadState {
  key: string;
  profile: SelfProfile | null;
  error: string | null;
}

const navItems: readonly DashboardNavItem<PatientSection>[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "appointments", label: "My Appointments", icon: CalendarDays },
  { id: "records", label: "Medical Records", icon: FileText },
  { id: "payments", label: "Payment History", icon: CreditCard },
  { id: "profile", label: "Profile & Account", icon: UserRound },
];

export default function PatientDashboardClient() {
  const { user, fetchWithAuth, refreshCurrentUser } = useAuth();
  const [section, setSection] = useState<PatientSection>("overview");
  const [statsReload, setStatsReload] = useState(0);
  const [profileReload, setProfileReload] = useState(0);
  const [isSyncingProfile, setIsSyncingProfile] = useState(false);

  const statsKey = `${user?.id ?? "none"}:${statsReload}`;
  const [statsState, setStatsState] = useState<OverviewStatsState | null>(null);

  const profileKey = `${user?.id ?? "none"}:${profileReload}`;
  const [profileState, setProfileState] = useState<ProfileLoadState | null>(null);

  useEffect(() => {
    if (section !== "overview" || !user?.id) {
      return;
    }

    const controller = new AbortController();

    async function loadStats() {
      try {
        const [allRes, pendingRes, confirmedRes, completedRes] =
          await Promise.all([
            fetchPatientAppointmentsRequest(
              fetchWithAuth,
              { page: 1, limit: 1 },
              controller.signal,
            ),
            fetchPatientAppointmentsRequest(
              fetchWithAuth,
              { status: "PENDING_PAYMENT", page: 1, limit: 1 },
              controller.signal,
            ),
            fetchPatientAppointmentsRequest(
              fetchWithAuth,
              { status: "CONFIRMED", page: 1, limit: 1 },
              controller.signal,
            ),
            fetchPatientAppointmentsRequest(
              fetchWithAuth,
              { status: "COMPLETED", page: 1, limit: 1 },
              controller.signal,
            ),
          ]);

        if (controller.signal.aborted) return;

        const firstError = !allRes.ok
          ? allRes.message
          : !pendingRes.ok
            ? pendingRes.message
            : !confirmedRes.ok
              ? confirmedRes.message
              : !completedRes.ok
                ? completedRes.message
                : null;

        setStatsState({
          key: statsKey,
          totalAppointments: allRes.ok ? allRes.data.pagination.total : null,
          pendingPayment: pendingRes.ok ? pendingRes.data.pagination.total : null,
          confirmed: confirmedRes.ok ? confirmedRes.data.pagination.total : null,
          completed: completedRes.ok ? completedRes.data.pagination.total : null,
          error: firstError,
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setStatsState({
          key: statsKey,
          totalAppointments: null,
          pendingPayment: null,
          confirmed: null,
          completed: null,
          error: "Could not load appointment statistics.",
        });
      }
    }

    void loadStats();

    return () => {
      controller.abort();
    };
  }, [fetchWithAuth, section, statsKey, user?.id]);

  useEffect(() => {
    if (section !== "profile" || !user?.id) {
      return;
    }

    const controller = new AbortController();

    async function loadProfile() {
      try {
        const result = await getMyProfileRequest(fetchWithAuth, controller.signal);
        if (controller.signal.aborted) return;
        setProfileState({
          key: profileKey,
          profile: result.ok ? result.data : null,
          error: result.ok ? null : result.message,
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setProfileState({
          key: profileKey,
          profile: null,
          error: "Could not load extended profile details.",
        });
      }
    }

    void loadProfile();

    return () => {
      controller.abort();
    };
  }, [fetchWithAuth, profileKey, section, user?.id]);

  const handleSyncProfile = useCallback(async () => {
    if (isSyncingProfile) return;
    setIsSyncingProfile(true);
    try {
      await refreshCurrentUser();
      setProfileReload((c) => c + 1);
    } finally {
      setIsSyncingProfile(false);
    }
  }, [isSyncingProfile, refreshCurrentUser]);

  const currentStats =
    statsState && statsState.key === statsKey ? statsState : null;
  const currentProfile =
    profileState && profileState.key === profileKey ? profileState : null;

  function formatKpi(value: number | null | undefined): string {
    if (!currentStats) return "…";
    if (value === null || value === undefined) return "—";
    return String(value);
  }

  return (
    <DashboardShell
      portalLabel="Patient Portal"
      pageTitle={
        section === "overview"
          ? `Welcome back, ${user?.name ?? "Patient"}`
          : (navItems.find((item) => item.id === section)?.label ??
            "Patient Dashboard")
      }
      pageSubtitle="Manage your consultations, records, and specialist bookings"
      roleBadgeLabel="PATIENT"
      roleBadgeClassName="bg-[#edf3ff] text-[#174ca7]"
      sidebarAccentClassName="bg-gradient-to-b from-[#0b2369] to-[#081a52]"
      activeItemClassName="bg-primary text-white shadow-sm"
      navItems={navItems}
      activeSection={section}
      onSelectSection={setSection}
      headerAction={
        <Link
          href={routes.specialistSearch}
          className="hidden items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[12px] font-bold text-white! shadow-sm transition-colors hover:bg-blue-800 sm:inline-flex"
        >
          <Search size={14} aria-hidden="true" />
          Find Specialists
        </Link>
      }
    >
      {section === "overview" && (
        <div className="space-y-6">
          {/* Status notice */}
          <div className="flex items-start gap-2.5 rounded-2xl border border-[#d6e4ff] bg-[#eef4ff] px-4 py-3 text-[12.5px] font-medium text-[#1e4386]">
            <CheckCircle2
              size={18}
              className="mt-0.5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <p>
              <strong className="font-bold">Connected:</strong> Your appointment
              overview and bookings are loaded live from the CareSync API. Medical
              records and payment gateway transaction history APIs are not yet
              implemented on the backend.
            </p>
          </div>

          {currentStats?.error && (
            <div
              role="alert"
              className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-2.5 text-[12px] font-medium text-red-700"
            >
              Some appointment counts could not be loaded: {currentStats.error}
            </div>
          )}

          {/* KPI cards from live API */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "Total Appointments",
                value: formatKpi(currentStats?.totalAppointments),
                hint: "All bookings on your account",
                icon: CalendarDays,
              },
              {
                label: "Pending Payment",
                value: formatKpi(currentStats?.pendingPayment),
                hint: "Awaiting payment verification",
                icon: Clock,
              },
              {
                label: "Confirmed Visits",
                value: formatKpi(currentStats?.confirmed),
                hint: "Verified & scheduled",
                icon: Stethoscope,
              },
              {
                label: "Completed Visits",
                value: formatKpi(currentStats?.completed),
                hint: "Finished consultations",
                icon: CheckCircle2,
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
                  <span className="flex size-10 items-center justify-center rounded-xl bg-[#edf3ff] text-primary">
                    <Icon size={18} aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-[11px] font-medium text-[#64748b]">
                  {hint}
                </p>
              </div>
            ))}
          </section>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <PatientAppointmentsSection
              title="Recent Appointments"
              limit={5}
              compact
              onViewAll={() => setSection("appointments")}
              onAppointmentMutated={() => setStatsReload((c) => c + 1)}
            />

            <section className="rounded-2xl border border-[#e3eaf6] bg-white p-6">
              <h2 className="text-[16px] font-extrabold text-navy">
                Quick Actions
              </h2>
              <div className="mt-4 space-y-2.5">
                <Link
                  href={routes.specialistSearch}
                  className="flex items-center gap-3 rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-3.5 transition-colors hover:border-[#bdd3ff] hover:bg-[#eef4ff]"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
                    <Search size={16} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-navy">
                      Find a Specialist
                    </p>
                    <p className="text-[11px] text-slate-ink">
                      Search doctors by department &amp; fee
                    </p>
                  </div>
                </Link>
                <Link
                  href={routes.departments}
                  className="flex items-center gap-3 rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-3.5 transition-colors hover:border-[#bdd3ff] hover:bg-[#eef4ff]"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
                    <Stethoscope size={16} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-navy">
                      Clinics &amp; Departments
                    </p>
                    <p className="text-[11px] text-slate-ink">
                      Explore CareSync medical specialties
                    </p>
                  </div>
                </Link>
                <Link
                  href={routes.hero}
                  className="flex items-center gap-3 rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-3.5 transition-colors hover:border-[#bdd3ff] hover:bg-[#eef4ff]"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
                    <Sparkles size={16} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-navy">
                      AI Health Assistant
                    </p>
                    <p className="text-[11px] text-slate-ink">
                      General health guidance UI
                    </p>
                  </div>
                </Link>
              </div>
            </section>
          </div>
        </div>
      )}

      {section === "appointments" && (
        <PatientAppointmentsSection
          onAppointmentMutated={() => setStatsReload((c) => c + 1)}
        />
      )}

      {section === "records" && (
        <section className="rounded-2xl border border-[#e3eaf6] bg-white p-6">
          <h2 className="text-[17px] font-extrabold text-navy">
            Medical Records &amp; Prescriptions
          </h2>
          <p className="mt-1 text-[13px] text-slate-ink">
            Consultation notes and prescriptions will be displayed here once the
            records API is available on the backend.
          </p>
          <div className="mt-5 rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] px-5 py-12 text-center">
            <FileText
              size={30}
              className="mx-auto text-[#7c94bd]"
              aria-hidden="true"
            />
            <p className="mt-3 text-[14px] font-bold text-navy">
              No records API available yet
            </p>
            <p className="mt-1 text-[12px] text-slate-ink">
              The backend does not currently expose medical record endpoints.
            </p>
          </div>
        </section>
      )}

      {section === "payments" && <PatientPaymentsSection />}

      {section === "profile" && (
        <section className="space-y-5 rounded-2xl border border-[#e3eaf6] bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-extrabold text-navy">
                Profile &amp; Account
              </h2>
              <p className="mt-1 text-[13px] text-slate-ink">
                Verified account details loaded from your live CareSync
                authentication session and profile API.
              </p>
            </div>
            <button
              type="button"
              disabled={isSyncingProfile}
              onClick={() => void handleSyncProfile()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#dce6f7] bg-white px-3 text-[12px] font-bold text-navy hover:bg-[#f4f7fc] disabled:opacity-60"
            >
              <RefreshCw
                size={13}
                className={isSyncingProfile ? "animate-spin text-primary" : undefined}
                aria-hidden="true"
              />
              {isSyncingProfile ? "Syncing…" : "Refresh profile"}
            </button>
          </div>

          <OperatorProfileAvatarSection
            isApproved
            fallbackClassName="bg-primary text-white text-[28px] font-extrabold"
            uploadButtonClassName="bg-primary hover:bg-blue-800"
            onSaved={() => setProfileReload((c) => c + 1)}
          />

          {currentProfile?.error && (
            <p
              role="alert"
              className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-2.5 text-[12px] font-medium text-red-700"
            >
              {currentProfile.error}
            </p>
          )}

          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-ink">
                Full Name
              </dt>
              <dd className="mt-1 text-[14px] font-bold text-navy">
                {currentProfile?.profile?.name ?? user?.name ?? "—"}
              </dd>
            </div>
            <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-ink">
                Email Address
              </dt>
              <dd className="mt-1 text-[14px] font-bold text-navy">
                {currentProfile?.profile?.email ?? user?.email ?? "—"}
              </dd>
            </div>
            <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-ink">
                Account Role
              </dt>
              <dd className="mt-1 text-[14px] font-bold text-navy">
                {user?.role ?? "—"}
              </dd>
            </div>
            <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-ink">
                Account Status
              </dt>
              <dd className="mt-1 text-[14px] font-bold text-emerald-700">
                {user?.isActive ? "Active" : "Inactive"}
              </dd>
            </div>
            {currentProfile?.profile?.phone && (
              <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-ink">
                  Phone
                </dt>
                <dd className="mt-1 text-[14px] font-bold text-navy">
                  {currentProfile.profile.phone}
                </dd>
              </div>
            )}
            {currentProfile?.profile?.location && (
              <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-ink">
                  Location
                </dt>
                <dd className="mt-1 text-[14px] font-bold text-navy">
                  {currentProfile.profile.location}
                </dd>
              </div>
            )}
            {currentProfile?.profile?.bio && (
              <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4 sm:col-span-2">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-ink">
                  Bio
                </dt>
                <dd className="mt-1 whitespace-pre-line text-[13px] text-slate-ink">
                  {currentProfile.profile.bio}
                </dd>
              </div>
            )}
          </dl>
        </section>
      )}
    </DashboardShell>
  );
}
