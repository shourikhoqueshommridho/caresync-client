"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BadgeCheck,
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  LayoutDashboard,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  UserRound,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  approveOperatorRequest,
  listAdminDepartmentsRequest,
  listAdminPaymentsRequest,
  listAdminUsersRequest,
  listOperatorsRequest,
  rejectOperatorRequest,
  type AdminPaymentRecord,
  type AdminRevenueByCurrency,
  type PaginationMeta,
} from "@/lib/admin";
import { listDoctorVerificationsRequest } from "@/lib/admin-doctor-verifications";
import type { OperatorApprovalStatus, SafeUser } from "@/lib/auth";
import { formatConsultationFee } from "@/lib/doctor-directory";
import AdminDepartmentsSection from "./AdminDepartmentsSection";
import AdminDoctorVerificationsSection from "./AdminDoctorVerificationsSection";
import AdminGlobalAnalyticsSection from "./AdminGlobalAnalyticsSection";
import AdminTransactionsSection from "./AdminTransactionsSection";
import AdminUsersSection from "./AdminUsersSection";
import DashboardShell, { type DashboardNavItem } from "./DashboardShell";
import OperatorProfileAvatarSection from "./OperatorProfileAvatarSection";

type AdminSection =
  | "overview"
  | "analytics"
  | "approvals"
  | "doctorVerifications"
  | "users"
  | "departments"
  | "transactions"
  | "profile";

type StatusCounts = Record<OperatorApprovalStatus, number | null>;

type NoticeState = {
  type: "success" | "error";
  message: string;
};

const OPERATORS_PER_PAGE = 8;

const STATUS_TABS: readonly {
  status: OperatorApprovalStatus;
  label: string;
}[] = [
  { status: "PENDING", label: "Pending" },
  { status: "APPROVED", label: "Approved" },
  { status: "REJECTED", label: "Rejected" },
];

const navItems: readonly DashboardNavItem<AdminSection>[] = [
  { id: "overview", label: "Platform Overview", icon: LayoutDashboard },
  { id: "analytics", label: "Global Analytics", icon: BarChart3 },
  { id: "approvals", label: "Operator Approvals", icon: UserCheck },
  { id: "doctorVerifications", label: "Doctor Verifications", icon: BadgeCheck },
  { id: "users", label: "User Management", icon: Users },
  { id: "departments", label: "Departments", icon: Building2 },
  { id: "transactions", label: "Transactions", icon: CreditCard },
  { id: "profile", label: "Admin Profile", icon: UserRound },
];

function isSafeImageUrl(url: string | undefined): url is string {
  if (!url) return false;
  return (
    url.startsWith("https://") ||
    url.startsWith("http://") ||
    url.startsWith("/")
  );
}

function formatDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getStatusBadgeClasses(status: OperatorApprovalStatus): string {
  if (status === "APPROVED") {
    return "border border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (status === "REJECTED") {
    return "border border-[#f1b8c2] bg-[#fff1f3] text-[#98263d]";
  }
  return "border border-amber-200 bg-amber-50 text-amber-800";
}

function OperatorAvatar({ operator }: { operator: SafeUser }) {
  const [imageFailed, setImageFailed] = useState(false);
  const initial = operator.name.trim().charAt(0).toUpperCase() || "O";

  if (isSafeImageUrl(operator.profileImage) && !imageFailed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={operator.profileImage}
        alt={operator.name}
        onError={() => setImageFailed(true)}
        className="size-10 shrink-0 rounded-full border border-[#dce6f7] object-cover object-top"
      />
    );
  }

  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[13px] font-extrabold text-indigo-700">
      {initial}
    </span>
  );
}

export default function AdminDashboardClient() {
  const { user, fetchWithAuth } = useAuth();
  const [section, setSection] = useState<AdminSection>("overview");

  // Operator approvals list state
  const [statusFilter, setStatusFilter] =
    useState<OperatorApprovalStatus>("PENDING");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  const [operators, setOperators] = useState<SafeUser[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: OPERATORS_PER_PAGE,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [isLoadingOperators, setIsLoadingOperators] = useState(true);
  const [operatorsError, setOperatorsError] = useState<string | null>(null);

  // Live overview & tab counts
  const [statusCounts, setStatusCounts] = useState<StatusCounts>({
    PENDING: null,
    APPROVED: null,
    REJECTED: null,
  });
  // Separate from operator account approval counts.
  const [pendingDoctorVerifications, setPendingDoctorVerifications] = useState<
    number | null
  >(null);
  const [pendingPreview, setPendingPreview] = useState<SafeUser[]>([]);
  const [totalUsersCount, setTotalUsersCount] = useState<number | null>(null);
  const [departmentsCount, setDepartmentsCount] = useState<number | null>(null);
  const [revenueByCurrency, setRevenueByCurrency] = useState<AdminRevenueByCurrency[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<AdminPaymentRecord[]>([]);
  const [isLoadingOverview, setIsLoadingOverview] = useState(true);

  // Actions & notifications
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<SafeUser | null>(null);
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  // Debounce search input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Close rejection confirmation modal on Escape
  useEffect(() => {
    if (!rejectTarget || actionLoadingId !== null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setRejectTarget(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [rejectTarget, actionLoadingId]);

  const loadCountsAndPreview = useCallback(async (): Promise<void> => {
    setIsLoadingOverview(true);
    try {
      const [
        pendingResult,
        approvedResult,
        rejectedResult,
        usersResult,
        departmentsResult,
        paymentsResult,
        doctorVerificationsResult,
      ] = await Promise.all([
        listOperatorsRequest(fetchWithAuth, {
          status: "PENDING",
          page: 1,
          limit: 5,
        }),
        listOperatorsRequest(fetchWithAuth, {
          status: "APPROVED",
          page: 1,
          limit: 1,
        }),
        listOperatorsRequest(fetchWithAuth, {
          status: "REJECTED",
          page: 1,
          limit: 1,
        }),
        listAdminUsersRequest(fetchWithAuth, { page: 1, limit: 1 }),
        listAdminDepartmentsRequest(fetchWithAuth, {
          page: 1,
          limit: 1,
          includeInactive: true,
        }),
        listAdminPaymentsRequest(fetchWithAuth, { page: 1, limit: 5 }),
        listDoctorVerificationsRequest(fetchWithAuth, {
          status: "PENDING",
          page: 1,
          limit: 1,
        }),
      ]);

      setStatusCounts({
        PENDING: pendingResult.ok ? pendingResult.data.pagination.total : null,
        APPROVED: approvedResult.ok ? approvedResult.data.pagination.total : null,
        REJECTED: rejectedResult.ok ? rejectedResult.data.pagination.total : null,
      });
      setPendingDoctorVerifications(
        doctorVerificationsResult.ok
          ? doctorVerificationsResult.data.pagination.total
          : null,
      );
      setTotalUsersCount(usersResult.ok ? usersResult.data.pagination.total : null);
      setDepartmentsCount(
        departmentsResult.ok ? departmentsResult.data.pagination.total : null,
      );
      setRevenueByCurrency(
        paymentsResult.ok ? paymentsResult.data.revenueByCurrency : [],
      );
      setRecentTransactions(paymentsResult.ok ? paymentsResult.data.payments : []);

      if (pendingResult.ok) {
        setPendingPreview(pendingResult.data.operators);
      } else {
        setPendingPreview([]);
      }
    } finally {
      setIsLoadingOverview(false);
    }
  }, [fetchWithAuth]);

  // Fetch counts & pending preview on mount and after mutations/refresh
  useEffect(() => {
    let active = true;
    const run = async () => {
      if (!active) return;
      await loadCountsAndPreview();
    };
    void run();
    return () => {
      active = false;
    };
  }, [loadCountsAndPreview, reloadTick]);

  // Fetch paginated operator list for current filter/search/page
  useEffect(() => {
    let active = true;

    const loadOperators = async () => {
      setIsLoadingOperators(true);
      setOperatorsError(null);

      const result = await listOperatorsRequest(fetchWithAuth, {
        page,
        limit: OPERATORS_PER_PAGE,
        status: statusFilter,
        search: debouncedSearch || undefined,
      });

      if (!active) return;

      if (!result.ok) {
        setOperators([]);
        setOperatorsError(result.message);
        setIsLoadingOperators(false);
        return;
      }

      const { operators: fetched, pagination: meta } = result.data;

      // If current page became empty after approving/rejecting the last item, step back.
      if (fetched.length === 0 && page > 1 && meta.total > 0) {
        setPage((prev) => Math.max(1, prev - 1));
        return;
      }

      setOperators(fetched);
      setPagination(meta);
      setIsLoadingOperators(false);
    };

    void loadOperators();

    return () => {
      active = false;
    };
  }, [fetchWithAuth, page, statusFilter, debouncedSearch, reloadTick]);

  const handleRefreshAll = () => {
    setNotice(null);
    setReloadTick((prev) => prev + 1);
  };

  const handleApprove = async (operator: SafeUser) => {
    if (actionLoadingId !== null) return;
    setActionLoadingId(operator.id);
    setNotice(null);

    try {
      const result = await approveOperatorRequest(fetchWithAuth, operator.id);
      if (!result.ok) {
        setNotice({ type: "error", message: result.message });
        return;
      }

      setNotice({
        type: "success",
        message: `${result.data.operator.name} has been approved and can now access operator features.`,
      });
      setReloadTick((prev) => prev + 1);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget || actionLoadingId !== null) return;
    const target = rejectTarget;
    setActionLoadingId(target.id);
    setNotice(null);

    try {
      const result = await rejectOperatorRequest(fetchWithAuth, target.id);
      if (!result.ok) {
        setRejectTarget(null);
        setNotice({ type: "error", message: result.message });
        return;
      }

      setRejectTarget(null);
      setNotice({
        type: "success",
        message: `${result.data.operator.name} has been rejected and remains blocked from protected operator features.`,
      });
      setReloadTick((prev) => prev + 1);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleSelectStatusTab = (nextStatus: OperatorApprovalStatus) => {
    setStatusFilter(nextStatus);
    setPage(1);
    setNotice(null);
  };

  const pendingCountLabel =
    statusCounts.PENDING === null ? "—" : String(statusCounts.PENDING);

  return (
    <DashboardShell
      portalLabel="Admin Portal"
      pageTitle={
        section === "overview"
          ? "Platform Administration"
          : navItems.find((item) => item.id === section)?.label ?? "Admin Dashboard"
      }
      pageSubtitle="Verify operators, manage users, departments, and platform transactions"
      roleBadgeLabel="ADMIN"
      roleBadgeClassName="bg-indigo-50 text-indigo-700"
      sidebarAccentClassName="bg-gradient-to-b from-[#111936] to-[#0a1026]"
      activeItemClassName="bg-indigo-600 text-white shadow-sm"
      navItems={navItems.map((item) => {
        if (
          item.id === "approvals" &&
          statusCounts.PENDING !== null &&
          statusCounts.PENDING > 0
        ) {
          return { ...item, badge: String(statusCounts.PENDING) };
        }
        if (
          item.id === "doctorVerifications" &&
          pendingDoctorVerifications !== null &&
          pendingDoctorVerifications > 0
        ) {
          return { ...item, badge: String(pendingDoctorVerifications) };
        }
        return item;
      })}
      activeSection={section}
      onSelectSection={setSection}
    >
      <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-[#d6e4ff] bg-[#eef4ff] px-4 py-3 text-[12.5px] font-medium text-[#1e4386]">
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
        <p>
          <strong className="font-bold">Authenticated Admin session:</strong>{" "}
          Operator Approvals, User Management, Department Management, and Platform Transactions
          are connected live to the backend database.
        </p>
      </div>

      {notice && (
        <div
          role={notice.type === "error" ? "alert" : "status"}
          className={`mb-5 flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-[13px] font-medium ${
            notice.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-[#f1b8c2] bg-[#fff1f3] text-[#98263d]"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {notice.type === "success" ? (
              <CheckCircle2
                size={18}
                className="mt-0.5 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                size={18}
                className="mt-0.5 shrink-0 text-[#c93855]"
                aria-hidden="true"
              />
            )}
            <p>{notice.message}</p>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notification"
            className="shrink-0 cursor-pointer rounded-lg p-1 opacity-70 hover:opacity-100"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      {section === "overview" && (
        <div className="space-y-6">
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "Total Users",
                value: isLoadingOverview
                  ? "…"
                  : totalUsersCount === null
                    ? "—"
                    : String(totalUsersCount),
                hint: "Live from /api/admin/users",
                icon: Users,
              },
              {
                label: "Pending Operators",
                value: isLoadingOverview ? "…" : pendingCountLabel,
                hint: "Live from /api/admin/operators",
                icon: UserCheck,
              },
              {
                label: "Departments",
                value: isLoadingOverview
                  ? "…"
                  : departmentsCount === null
                    ? "—"
                    : String(departmentsCount),
                hint: "Live from /api/admin/departments",
                icon: Building2,
              },
              {
                label: "Platform Revenue",
                value: isLoadingOverview
                  ? "…"
                  : revenueByCurrency.length === 0
                    ? formatConsultationFee(0, "BDT")
                    : revenueByCurrency
                        .map((row) =>
                          formatConsultationFee(row.totalMinorUnits, row.currency),
                        )
                        .join(" · "),
                hint: "Verified PAID transactions only",
                icon: CreditCard,
              },
            ].map(({ label, value, hint, icon: Icon }) => (
              <div
                key={label}
                className="rounded-2xl border border-[#e3eaf6] bg-white p-5 shadow-[0_8px_24px_-18px_rgba(9,30,92,0.28)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[12px] font-semibold text-slate-ink">{label}</p>
                    <p className="mt-1.5 text-[26px] font-extrabold leading-none text-navy">
                      {value}
                    </p>
                  </div>
                  <span className="flex size-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                    <Icon size={18} aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-[11px] font-medium text-[#64748b]">{hint}</p>
              </div>
            ))}
          </section>

          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-2xl border border-[#e3eaf6] bg-white p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-extrabold text-navy">
                  Operator Approval Queue
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("PENDING");
                    setPage(1);
                    setSection("approvals");
                  }}
                  className="cursor-pointer text-[12px] font-bold text-primary hover:underline"
                >
                  Open queue
                </button>
              </div>

              {isLoadingOverview ? (
                <div className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] px-5 py-10 text-[13px] font-medium text-slate-ink">
                  <Loader2 size={18} className="animate-spin text-primary" aria-hidden="true" />
                  Loading pending operators…
                </div>
              ) : pendingPreview.length === 0 ? (
                <div className="mt-5 rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] px-5 py-10 text-center">
                  <UserCheck size={28} className="mx-auto text-[#7c94bd]" aria-hidden="true" />
                  <p className="mt-3 text-[14px] font-bold text-navy">
                    No pending operators
                  </p>
                  <p className="mt-1 text-[12px] text-slate-ink">
                    New operator registrations waiting for review will appear here.
                  </p>
                </div>
              ) : (
                <ul className="mt-4 divide-y divide-[#edf2fb]">
                  {pendingPreview.map((operator) => (
                    <li
                      key={operator.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <OperatorAvatar operator={operator} />
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] font-bold text-navy">
                            {operator.name}
                          </p>
                          <p className="truncate text-[12px] text-slate-ink">
                            {operator.email}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setStatusFilter("PENDING");
                          setPage(1);
                          setSection("approvals");
                        }}
                        className="cursor-pointer rounded-lg border border-[#d6e4ff] bg-[#eef4ff] px-3 py-1.5 text-[11.5px] font-bold text-primary transition-colors hover:bg-[#dfeaff]"
                      >
                        Review
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-[#e3eaf6] bg-white p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-extrabold text-navy">
                  Recent Transactions
                </h2>
                <button
                  type="button"
                  onClick={() => setSection("transactions")}
                  className="cursor-pointer text-[12px] font-bold text-primary hover:underline"
                >
                  View all
                </button>
              </div>
              {isLoadingOverview ? (
                <div className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] px-5 py-10 text-[13px] font-medium text-slate-ink">
                  <Loader2 size={18} className="animate-spin text-primary" aria-hidden="true" />
                  Loading recent transactions…
                </div>
              ) : recentTransactions.length === 0 ? (
                <div className="mt-5 rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] px-5 py-10 text-center">
                  <CreditCard size={28} className="mx-auto text-[#7c94bd]" aria-hidden="true" />
                  <p className="mt-3 text-[14px] font-bold text-navy">No transactions yet</p>
                  <p className="mt-1 text-[12px] text-slate-ink">
                    Verified and attempted payments will appear here.
                  </p>
                </div>
              ) : (
                <ul className="mt-4 divide-y divide-[#edf2fb]">
                  {recentTransactions.map((payment) => (
                    <li
                      key={payment.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-bold text-navy">
                          {payment.patientName ?? "Patient"}
                        </p>
                        <p className="truncate font-mono text-[11px] text-slate-ink">
                          {payment.providerReference ?? payment.id}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[13px] font-extrabold text-navy">
                          {formatConsultationFee(payment.amountMinorUnits, payment.currency)}
                        </p>
                        <p className="text-[11px] font-semibold text-slate-ink">
                          {payment.status} · {formatDate(payment.verifiedAt ?? payment.createdAt)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}

      {section === "approvals" && (
        <section className="rounded-2xl border border-[#e3eaf6] bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-[17px] font-extrabold text-navy">
                Operator Approvals
              </h2>
              <p className="mt-1 text-[13px] text-slate-ink">
                Review live operator accounts from MongoDB and approve or reject access.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRefreshAll}
              disabled={isLoadingOperators || actionLoadingId !== null}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#dce6f7] bg-[#f8faff] px-3.5 py-2 text-[12.5px] font-bold text-navy transition-colors hover:bg-[#eef4ff] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={14}
                className={isLoadingOperators ? "animate-spin" : undefined}
                aria-hidden="true"
              />
              Refresh
            </button>
          </div>

          {/* Status tabs + Search bar */}
          <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label="Filter operators by approval status"
              className="inline-flex flex-wrap gap-1.5 rounded-xl bg-[#f4f7fc] p-1"
            >
              {STATUS_TABS.map(({ status, label }) => {
                const isActive = statusFilter === status;
                const count = statusCounts[status];
                return (
                  <button
                    key={status}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectStatusTab(status)}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-[12.5px] font-bold transition-colors ${
                      isActive
                        ? "bg-white text-navy shadow-sm"
                        : "text-slate-ink hover:text-navy"
                    }`}
                  >
                    <span>{label}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                        isActive
                          ? "bg-indigo-50 text-indigo-700"
                          : "bg-[#e6edf8] text-slate-ink"
                      }`}
                    >
                      {count === null ? "—" : count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:max-w-[300px]">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7c94bd]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by name or email…"
                aria-label="Search operators by name or email"
                className="w-full rounded-xl border border-[#dce6f7] bg-[#f8faff] py-2 pl-10 pr-9 text-[13px] font-medium text-navy placeholder:text-[#8697b3] focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15"
              />
              {searchInput.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-[#7c94bd] hover:text-navy"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Operator list */}
          <div className="mt-5">
            {isLoadingOperators ? (
              <div className="flex items-center justify-center gap-2.5 rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] px-5 py-14 text-[13px] font-medium text-slate-ink">
                <Loader2 size={18} className="animate-spin text-primary" aria-hidden="true" />
                Loading {statusFilter.toLowerCase()} operators…
              </div>
            ) : operatorsError ? (
              <div className="rounded-xl border border-[#f1b8c2] bg-[#fff1f3] px-5 py-10 text-center">
                <AlertCircle
                  size={28}
                  className="mx-auto text-[#c93855]"
                  aria-hidden="true"
                />
                <p className="mt-3 text-[14px] font-bold text-[#98263d]">
                  Could not load operators
                </p>
                <p className="mt-1 text-[12.5px] text-[#98263d]/90">
                  {operatorsError}
                </p>
                <button
                  type="button"
                  onClick={handleRefreshAll}
                  className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e3a3b0] bg-white px-4 py-2 text-[12.5px] font-bold text-[#98263d] hover:bg-[#fff7f8]"
                >
                  <RefreshCw size={14} aria-hidden="true" />
                  Try again
                </button>
              </div>
            ) : operators.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] px-5 py-14 text-center">
                <UserCheck
                  size={30}
                  className="mx-auto text-[#7c94bd]"
                  aria-hidden="true"
                />
                <p className="mt-3 text-[14px] font-bold text-navy">
                  {debouncedSearch
                    ? `No ${statusFilter.toLowerCase()} operators match "${debouncedSearch}"`
                    : `No ${statusFilter.toLowerCase()} operators found`}
                </p>
                <p className="mt-1 text-[12.5px] text-slate-ink">
                  {debouncedSearch
                    ? "Try a different name or email search, or switch status tabs."
                    : "Records from MongoDB will appear here automatically."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-[#e3eaf6]">
                <table className="w-full min-w-[700px] border-collapse text-left">
                  <thead className="bg-[#f8faff] text-[11px] font-bold uppercase tracking-wide text-slate-ink">
                    <tr>
                      <th className="px-4 py-3">Operator</th>
                      <th className="px-4 py-3">Department</th>
                      <th className="px-4 py-3">Approval Status</th>
                      <th className="px-4 py-3">Account</th>
                      <th className="px-4 py-3">Registered</th>
                      <th className="px-4 py-3">Updated</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf2fb] text-[13px]">
                    {operators.map((operator) => {
                      const effectiveStatus: OperatorApprovalStatus =
                        operator.operatorApprovalStatus ?? "PENDING";
                      const isRowBusy = actionLoadingId === operator.id;
                      const isAnyBusy = actionLoadingId !== null;

                      return (
                        <tr
                          key={operator.id}
                          className="transition-colors hover:bg-[#fafcff]"
                        >
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <OperatorAvatar operator={operator} />
                              <div className="min-w-0">
                                <p className="truncate font-bold text-navy">
                                  {operator.name}
                                </p>
                                <p className="truncate text-[12px] text-slate-ink">
                                  {operator.email}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-[12px] font-medium text-navy">
                            {operator.department ? (
                              <span className="inline-flex rounded-full bg-[#eef4ff] px-2.5 py-0.5 text-[11px] font-bold text-primary">
                                {operator.department.name}
                              </span>
                            ) : (
                              <span className="text-slate-ink/70">Not assigned</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${getStatusBadgeClasses(
                                effectiveStatus,
                              )}`}
                            >
                              {effectiveStatus}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`text-[12px] font-semibold ${
                                operator.isActive
                                  ? "text-emerald-700"
                                  : "text-[#98263d]"
                              }`}
                            >
                              {operator.isActive ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-[12px] text-slate-ink">
                            {formatDate(operator.createdAt)}
                          </td>
                          <td className="px-4 py-3.5 text-[12px] text-slate-ink">
                            {formatDate(operator.updatedAt)}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="inline-flex items-center justify-end gap-2">
                              {effectiveStatus !== "APPROVED" && (
                                <button
                                  type="button"
                                  disabled={isAnyBusy}
                                  onClick={() => void handleApprove(operator)}
                                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-[12px] font-bold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                  {isRowBusy ? (
                                    <Loader2
                                      size={13}
                                      className="animate-spin"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <CheckCircle2 size={13} aria-hidden="true" />
                                  )}
                                  Approve
                                </button>
                              )}
                              {effectiveStatus !== "REJECTED" && (
                                <button
                                  type="button"
                                  disabled={isAnyBusy}
                                  onClick={() => setRejectTarget(operator)}
                                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#f1b8c2] bg-[#fff1f3] px-3 py-1.5 text-[12px] font-bold text-[#98263d] transition-colors hover:bg-[#ffe4e8] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                  <XCircle size={13} aria-hidden="true" />
                                  Reject
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Pagination */}
          {!isLoadingOperators && !operatorsError && pagination.total > 0 && (
            <div className="mt-4 flex flex-col items-center justify-between gap-3 border-t border-[#edf2fb] pt-4 sm:flex-row">
              <p className="text-[12px] font-medium text-slate-ink">
                Showing page <strong className="text-navy">{pagination.page}</strong> of{" "}
                <strong className="text-navy">{pagination.totalPages}</strong> (
                <strong className="text-navy">{pagination.total}</strong>{" "}
                {pagination.total === 1 ? "operator" : "operators"})
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!pagination.hasPrevPage || isLoadingOperators}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#dce6f7] bg-white px-3 py-1.5 text-[12px] font-bold text-navy transition-colors hover:bg-[#f4f7fc] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronLeft size={14} aria-hidden="true" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!pagination.hasNextPage || isLoadingOperators}
                  onClick={() => setPage((prev) => prev + 1)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#dce6f7] bg-white px-3 py-1.5 text-[12px] font-bold text-navy transition-colors hover:bg-[#f4f7fc] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                  <ChevronRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {section === "doctorVerifications" && (
        <AdminDoctorVerificationsSection
          fetchWithAuth={fetchWithAuth}
          onNotice={setNotice}
          onDataChanged={() => setReloadTick((prev) => prev + 1)}
        />
      )}

      {section === "users" && (
        <AdminUsersSection
          currentAdminId={user?.id}
          fetchWithAuth={fetchWithAuth}
          onNotice={setNotice}
          onDataChanged={() => setReloadTick((prev) => prev + 1)}
        />
      )}

      {section === "departments" && (
        <AdminDepartmentsSection fetchWithAuth={fetchWithAuth} onNotice={setNotice} />
      )}

      {section === "analytics" && (
        <AdminGlobalAnalyticsSection fetchWithAuth={fetchWithAuth} />
      )}

      {section === "transactions" && (
        <AdminTransactionsSection fetchWithAuth={fetchWithAuth} />
      )}

      {section === "profile" && (
        <section className="rounded-2xl border border-[#e3eaf6] bg-white p-6">
          <h2 className="text-[17px] font-extrabold text-navy">Administrator Profile</h2>
          <p className="mt-1 text-[13px] text-slate-ink">
            Verified account details loaded from your live CareSync authentication session.
          </p>
          <div className="mt-5">
            <OperatorProfileAvatarSection
              isApproved
              fallbackClassName="bg-primary text-white text-[28px] font-extrabold"
              uploadButtonClassName="bg-primary hover:bg-blue-800"
            />
          </div>
          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-ink">Full Name</dt>
              <dd className="mt-1 text-[14px] font-bold text-navy">{user?.name ?? "—"}</dd>
            </div>
            <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-ink">Email Address</dt>
              <dd className="mt-1 text-[14px] font-bold text-navy">{user?.email ?? "—"}</dd>
            </div>
            <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-ink">Role</dt>
              <dd className="mt-1 text-[14px] font-bold text-navy">{user?.role ?? "—"}</dd>
            </div>
            <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-ink">Account Status</dt>
              <dd className="mt-1 text-[14px] font-bold text-emerald-700">
                {user?.isActive ? "Active" : "Inactive"}
              </dd>
            </div>
          </dl>
        </section>
      )}

      {/* Confirmation modal before rejecting an operator */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-operator-title"
        >
          <div
            className="fixed inset-0 bg-[#091e5c]/50 backdrop-blur-[1px]"
            aria-hidden="true"
            onClick={() => {
              if (actionLoadingId === null) {
                setRejectTarget(null);
              }
            }}
          />
          <div className="relative z-10 w-full max-w-[440px] rounded-2xl border border-[#e3eaf6] bg-white p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#fff1f3] text-[#c93855]">
                <XCircle size={20} aria-hidden="true" />
              </span>
              <div>
                <h3
                  id="reject-operator-title"
                  className="text-[16px] font-extrabold text-navy"
                >
                  Reject operator account?
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-slate-ink">
                  You are about to set{" "}
                  <strong className="font-bold text-navy">{rejectTarget.name}</strong> (
                  {rejectTarget.email}) to{" "}
                  <strong className="font-bold text-[#98263d]">REJECTED</strong>.
                  Protected operator features will remain blocked.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={actionLoadingId !== null}
                onClick={() => setRejectTarget(null)}
                className="cursor-pointer rounded-xl border border-[#dce6f7] bg-white px-4 py-2 text-[12.5px] font-bold text-navy transition-colors hover:bg-[#f4f7fc] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoadingId !== null}
                onClick={() => void handleConfirmReject()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#c93855] px-4 py-2 text-[12.5px] font-bold text-white transition-colors hover:bg-[#a92c46] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {actionLoadingId === rejectTarget.id && (
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                )}
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
