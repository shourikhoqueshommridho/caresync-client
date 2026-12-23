"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import {
  listAdminUsersRequest,
  updateAdminUserRoleRequest,
  updateAdminUserStatusRequest,
  type AuthFetchFn,
  type PaginationMeta,
} from "@/lib/admin";
import type { SafeUser, UserRole } from "@/lib/auth";

interface AdminUsersSectionProps {
  currentAdminId?: string;
  fetchWithAuth: AuthFetchFn;
  onNotice: (notice: { type: "success" | "error"; message: string } | null) => void;
  onDataChanged: () => void;
}

type PendingAction =
  | { kind: "status"; user: SafeUser; nextActive: boolean }
  | { kind: "role"; user: SafeUser; nextRole: UserRole };

const USERS_PER_PAGE = 10;

const ROLE_OPTIONS: readonly UserRole[] = ["PATIENT", "OPERATOR", "ADMIN"];

function formatDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getRoleBadgeClasses(role: UserRole): string {
  if (role === "ADMIN") {
    return "border border-indigo-200 bg-indigo-50 text-indigo-700";
  }
  if (role === "OPERATOR") {
    return "border border-sky-200 bg-sky-50 text-sky-700";
  }
  return "border border-[#d9e4f7] bg-[#f4f7fc] text-navy";
}

export default function AdminUsersSection({
  currentAdminId,
  fetchWithAuth,
  onNotice,
  onDataChanged,
}: AdminUsersSectionProps) {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | UserRole>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [page, setPage] = useState(1);

  const [users, setUsers] = useState<SafeUser[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: USERS_PER_PAGE,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;

    const loadUsers = async () => {
      setIsLoading(true);
      setErrorMessage(null);

      const result = await listAdminUsersRequest(fetchWithAuth, {
        page,
        limit: USERS_PER_PAGE,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(roleFilter !== "ALL" ? { role: roleFilter } : {}),
        ...(statusFilter !== "ALL" ? { isActive: statusFilter === "ACTIVE" } : {}),
      });

      if (!active) return;

      if (!result.ok) {
        setUsers([]);
        setErrorMessage(result.message);
        setIsLoading(false);
        return;
      }

      setUsers(result.data.users);
      setPagination(result.data.pagination);
      setIsLoading(false);
    };

    void loadUsers();
    return () => {
      active = false;
    };
  }, [debouncedSearch, fetchWithAuth, page, reloadTick, roleFilter, statusFilter]);

  const handleConfirmAction = async () => {
    if (!pendingAction || isSubmitting) return;
    setIsSubmitting(true);
    onNotice(null);

    try {
      if (pendingAction.kind === "status") {
        const result = await updateAdminUserStatusRequest(
          fetchWithAuth,
          pendingAction.user.id,
          pendingAction.nextActive,
        );
        if (!result.ok) {
          onNotice({ type: "error", message: result.message });
          setPendingAction(null);
          return;
        }
        onNotice({
          type: "success",
          message: `${result.data.user.name} has been ${
            result.data.user.isActive ? "activated" : "deactivated"
          }.`,
        });
      } else {
        const result = await updateAdminUserRoleRequest(
          fetchWithAuth,
          pendingAction.user.id,
          pendingAction.nextRole,
        );
        if (!result.ok) {
          onNotice({ type: "error", message: result.message });
          setPendingAction(null);
          return;
        }
        onNotice({
          type: "success",
          message: `${result.data.user.name}'s role has been updated to ${result.data.user.role}.`,
        });
      }

      setPendingAction(null);
      setReloadTick((prev) => prev + 1);
      onDataChanged();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="rounded-2xl border border-[#e3eaf6] bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-extrabold text-navy">User Management</h2>
          <p className="mt-1 text-[13px] text-slate-ink">
            Manage platform accounts, roles, and active status directly from MongoDB.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-[#dce6f7] bg-[#f4f7fc] px-3 py-1 text-[12px] font-bold text-navy">
            {isLoading ? "…" : `${pagination.total} total`}
          </span>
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
            placeholder="Search by name or email…"
            aria-label="Search users"
            className="w-full rounded-xl border border-[#dce6f7] bg-[#f8faff] py-2 pl-9 pr-3 text-[13px] text-navy outline-none transition-colors focus:border-primary focus:bg-white"
          />
        </div>

        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(event) => {
            setRoleFilter(event.currentTarget.value as "ALL" | UserRole);
            setPage(1);
          }}
          className="cursor-pointer rounded-xl border border-[#dce6f7] bg-white px-3 py-2 text-[13px] font-semibold text-navy outline-none focus:border-primary"
        >
          <option value="ALL">All Roles</option>
          <option value="PATIENT">Patient</option>
          <option value="OPERATOR">Operator</option>
          <option value="ADMIN">Admin</option>
        </select>

        <select
          aria-label="Filter by account status"
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.currentTarget.value as "ALL" | "ACTIVE" | "INACTIVE");
            setPage(1);
          }}
          className="cursor-pointer rounded-xl border border-[#dce6f7] bg-white px-3 py-2 text-[13px] font-semibold text-navy outline-none focus:border-primary"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      {isLoading ? (
        <div className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] px-5 py-12 text-[13px] font-medium text-slate-ink">
          <Loader2 size={18} className="animate-spin text-primary" aria-hidden="true" />
          Loading users…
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
      ) : users.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] px-5 py-12 text-center">
          <Users size={30} className="mx-auto text-[#7c94bd]" aria-hidden="true" />
          <p className="mt-3 text-[14px] font-bold text-navy">No matching users found</p>
          <p className="mt-1 text-[12px] text-slate-ink">
            Try adjusting your search or filter criteria.
          </p>
        </div>
      ) : (
        <div className="mt-5 overflow-x-auto rounded-xl border border-[#e3eaf6]">
          <table className="min-w-full divide-y divide-[#eaf0fa] text-left text-[13px]">
            <thead className="bg-[#f8faff] text-[11px] font-bold uppercase tracking-wide text-[#58698b]">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf2fb] bg-white">
              {users.map((entry) => {
                const isSelf = currentAdminId === entry.id;
                return (
                  <tr key={entry.id} className="hover:bg-[#f9fbff]">
                    <td className="px-4 py-3">
                      <p className="font-bold text-navy">
                        {entry.name}
                        {isSelf && (
                          <span className="ml-2 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                            You
                          </span>
                        )}
                      </p>
                      <p className="text-[12px] text-slate-ink">{entry.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${getRoleBadgeClasses(
                          entry.role,
                        )}`}
                      >
                        {entry.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          entry.isActive
                            ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border border-[#f1b8c2] bg-[#fff1f3] text-[#98263d]"
                        }`}
                      >
                        {entry.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[12px] text-slate-ink">
                      {formatDate(entry.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <select
                          aria-label={`Change role for ${entry.name}`}
                          value={entry.role}
                          disabled={isSelf || isSubmitting}
                          onChange={(event) => {
                            const nextRole = event.currentTarget.value as UserRole;
                            if (nextRole !== entry.role) {
                              setPendingAction({ kind: "role", user: entry, nextRole });
                            }
                          }}
                          className="cursor-pointer rounded-lg border border-[#dce6f7] bg-white px-2.5 py-1.5 text-[11.5px] font-bold text-navy outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {ROLE_OPTIONS.map((roleOption) => (
                            <option key={roleOption} value={roleOption}>
                              {roleOption}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          disabled={(isSelf && entry.isActive) || isSubmitting}
                          onClick={() =>
                            setPendingAction({
                              kind: "status",
                              user: entry,
                              nextActive: !entry.isActive,
                            })
                          }
                          className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11.5px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                            entry.isActive
                              ? "border-[#f1b8c2] bg-[#fff1f3] text-[#98263d] hover:bg-[#ffe4e8]"
                              : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          }`}
                        >
                          {entry.isActive ? (
                            <>
                              <UserX size={13} aria-hidden="true" />
                              Deactivate
                            </>
                          ) : (
                            <>
                              <UserCheck size={13} aria-hidden="true" />
                              Activate
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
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

      {pendingAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-user-action-title"
        >
          <div
            className="fixed inset-0 bg-[#091e5c]/50 backdrop-blur-[1px]"
            aria-hidden="true"
            onClick={() => {
              if (!isSubmitting) setPendingAction(null);
            }}
          />
          <div className="relative z-10 w-full max-w-[440px] rounded-2xl border border-[#e3eaf6] bg-white p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <ShieldAlert size={20} aria-hidden="true" />
              </span>
              <div>
                <h3 id="admin-user-action-title" className="text-[16px] font-extrabold text-navy">
                  {pendingAction.kind === "status"
                    ? pendingAction.nextActive
                      ? "Activate user account?"
                      : "Deactivate user account?"
                    : "Change user role?"}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-slate-ink">
                  {pendingAction.kind === "status" ? (
                    <>
                      You are about to{" "}
                      <strong className="font-bold text-navy">
                        {pendingAction.nextActive ? "activate" : "deactivate"}
                      </strong>{" "}
                      <strong className="font-bold text-navy">{pendingAction.user.name}</strong> (
                      {pendingAction.user.email}).
                    </>
                  ) : (
                    <>
                      Change <strong className="font-bold text-navy">{pendingAction.user.name}</strong>
                      &apos;s role from{" "}
                      <strong className="font-bold text-navy">{pendingAction.user.role}</strong> to{" "}
                      <strong className="font-bold text-primary">{pendingAction.nextRole}</strong>?
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setPendingAction(null)}
                className="cursor-pointer rounded-xl border border-[#dce6f7] bg-white px-4 py-2 text-[12.5px] font-bold text-navy hover:bg-[#f4f7fc] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => void handleConfirmAction()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-[12.5px] font-bold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
