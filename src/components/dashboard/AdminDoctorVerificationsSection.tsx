"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  AlertCircle,
  AlertTriangle,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  GraduationCap,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Stethoscope,
  X,
  XCircle,
} from "lucide-react";
import type { AuthFetchFn, PaginationMeta } from "@/lib/admin";
import {
  formatConsultationFee,
  type SupportedCurrency,
} from "@/lib/doctor-directory";
import {
  PROFILE_VERIFICATION_STATUSES,
  type ProfileVerificationStatus,
  type ProfessionalProfileData,
} from "@/lib/doctor-profile";
import {
  approveDoctorVerificationRequest,
  getDoctorVerificationDetailRequest,
  listDoctorVerificationsRequest,
  rejectDoctorVerificationRequest,
  type AdminVerificationDetailResponseData,
  type AdminVerificationSummary,
} from "@/lib/admin-doctor-verifications";
import {
  formatConsultationModeLabel,
  type ConsultationMode,
} from "@/lib/booking";

interface AdminDoctorVerificationsSectionProps {
  fetchWithAuth: AuthFetchFn;
  onNotice: (
    notice: { type: "success" | "error"; message: string } | null,
  ) => void;
  onDataChanged?: () => void;
}

type StatusCounts = Record<ProfileVerificationStatus, number | null>;
type ModalMode = "detail" | "approve-confirm" | "reject-confirm";

const VERIFICATIONS_PER_PAGE = 8;

const STATUS_TABS: readonly {
  status: ProfileVerificationStatus;
  label: string;
}[] = [
  { status: "PENDING", label: "Pending" },
  { status: "APPROVED", label: "Approved" },
  { status: "REJECTED", label: "Rejected" },
  { status: "NOT_SUBMITTED", label: "Not Submitted" },
];

const STATUS_BADGE_CLASSES: Readonly<Record<ProfileVerificationStatus, string>> =
  {
    PENDING: "border border-amber-200 bg-amber-50 text-amber-800",
    APPROVED: "border border-emerald-200 bg-emerald-50 text-emerald-700",
    REJECTED: "border border-[#f1b8c2] bg-[#fff1f3] text-[#98263d]",
    NOT_SUBMITTED: "border border-[#d6e2f5] bg-[#f1f5fb] text-[#475569]",
  };

function formatDate(isoString: string | undefined): string {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/**
 * Private supporting documents are external HTTPS URLs. Only validated HTTPS
 * links may be rendered, and only inside this admin-only review interface.
 */
function getSafeHttpsDocumentUrl(url: string | undefined): string | null {
  if (!url || url.trim().length === 0 || url.trim().length > 500) return null;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function getReviewSnapshot(detail: AdminVerificationDetailResponseData): ProfessionalProfileData {
  return detail.submittedSnapshot ?? detail.draft;
}

export default function AdminDoctorVerificationsSection({
  fetchWithAuth,
  onNotice,
  onDataChanged,
}: AdminDoctorVerificationsSectionProps) {
  const [statusFilter, setStatusFilter] =
    useState<ProfileVerificationStatus>("PENDING");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  const [verifications, setVerifications] = useState<AdminVerificationSummary[]>(
    [],
  );
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: VERIFICATIONS_PER_PAGE,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [queueError, setQueueError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [statusCounts, setStatusCounts] = useState<StatusCounts>({
    PENDING: null,
    APPROVED: null,
    REJECTED: null,
    NOT_SUBMITTED: null,
  });

  const [selectedOperatorId, setSelectedOperatorId] = useState<string | null>(
    null,
  );
  const [detail, setDetail] =
    useState<AdminVerificationDetailResponseData | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailReloadTick, setDetailReloadTick] = useState(0);
  const [modalMode, setModalMode] = useState<ModalMode>("detail");

  const [adminNotes, setAdminNotes] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [isConflict, setIsConflict] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const refreshAll = useCallback(() => {
    setReloadTick((tick) => tick + 1);
    onDataChanged?.();
  }, [onDataChanged]);

  // Load status counts for all four tabs (independent of the current page filter).
  useEffect(() => {
    let active = true;

    async function loadCounts() {
      const results = await Promise.all(
        PROFILE_VERIFICATION_STATUSES.map((status) =>
          listDoctorVerificationsRequest(fetchWithAuth, {
            status,
            page: 1,
            limit: 1,
          }),
        ),
      );
      if (!active) return;

      const nextCounts = {} as StatusCounts;
      PROFILE_VERIFICATION_STATUSES.forEach((status, index) => {
        const result = results[index];
        nextCounts[status] = result?.ok ? result.data.pagination.total : null;
      });
      setStatusCounts(nextCounts);
    }

    void loadCounts();
    return () => {
      active = false;
    };
  }, [fetchWithAuth, reloadTick]);

  // Load the paginated verification queue.
  useEffect(() => {
    const controller = new AbortController();

    async function loadQueue() {
      setIsLoading(true);
      setQueueError(null);

      try {
        const result = await listDoctorVerificationsRequest(
          fetchWithAuth,
          {
            page,
            limit: VERIFICATIONS_PER_PAGE,
            status: statusFilter,
            ...(debouncedSearch ? { search: debouncedSearch } : {}),
          },
          controller.signal,
        );
        if (controller.signal.aborted) return;

        if (!result.ok) {
          setVerifications([]);
          setQueueError(result.message);
          setIsLoading(false);
          return;
        }

        // Step back if the current page became empty after a review mutation.
        if (
          result.data.verifications.length === 0 &&
          page > 1 &&
          result.data.pagination.total > 0
        ) {
          setPage((prev) => Math.max(1, prev - 1));
          return;
        }

        setVerifications(result.data.verifications);
        setPagination(result.data.pagination);
        setIsLoading(false);
      } catch (error) {
        if (
          controller.signal.aborted ||
          (error instanceof DOMException && error.name === "AbortError")
        ) {
          return;
        }
        setQueueError("Could not load doctor verifications from the server.");
        setIsLoading(false);
      }
    }

    void loadQueue();
    return () => controller.abort();
  }, [debouncedSearch, fetchWithAuth, page, reloadTick, statusFilter]);

  // Load detail for the selected operator whenever the modal/reload key changes.
  const detailKey = `${selectedOperatorId ?? "none"}:${detailReloadTick}`;
  useEffect(() => {
    if (!selectedOperatorId) return;
    const controller = new AbortController();

    async function loadDetail() {
      setIsLoadingDetail(true);
      setDetailError(null);

      try {
        const result = await getDoctorVerificationDetailRequest(
          fetchWithAuth,
          selectedOperatorId ?? "",
          controller.signal,
        );
        if (controller.signal.aborted) return;

        if (!result.ok) {
          setDetail(null);
          setDetailError(result.message);
          setIsLoadingDetail(false);
          return;
        }

        setDetail(result.data);
        setIsLoadingDetail(false);
      } catch (error) {
        if (
          controller.signal.aborted ||
          (error instanceof DOMException && error.name === "AbortError")
        ) {
          return;
        }
        setDetail(null);
        setDetailError("Could not load the verification detail from the server.");
        setIsLoadingDetail(false);
      }
    }

    void loadDetail();
    return () => controller.abort();
    // detailKey ensures stale responses from a previous operator are ignored.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detailKey, fetchWithAuth]);

  useEffect(() => {
    if (!selectedOperatorId || isReviewing) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeModal();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReviewing, selectedOperatorId]);

  function closeModal() {
    if (isReviewing) return;
    setSelectedOperatorId(null);
    setDetail(null);
    setDetailError(null);
    setModalMode("detail");
    setAdminNotes("");
    setRejectReason("");
    setActionError(null);
    setIsConflict(false);
  }

  function openReview(operatorId: string) {
    setSelectedOperatorId(operatorId);
    setDetail(null);
    setDetailError(null);
    setModalMode("detail");
    setAdminNotes("");
    setRejectReason("");
    setActionError(null);
    setIsConflict(false);
    setDetailReloadTick((tick) => tick + 1);
  }

  function selectStatusTab(nextStatus: ProfileVerificationStatus) {
    setStatusFilter(nextStatus);
    setPage(1);
  }

  async function handleMutation(kind: "approve" | "reject") {
    if (!selectedOperatorId || isReviewing) return;
    if (kind === "reject" && rejectReason.trim().length < 5) {
      setActionError("Rejection reason must be at least 5 characters.");
      setIsConflict(false);
      return;
    }

    setIsReviewing(true);
    setActionError(null);
    setIsConflict(false);

    try {
      const result =
        kind === "approve"
          ? await approveDoctorVerificationRequest(fetchWithAuth, selectedOperatorId, {
              ...(adminNotes.trim() ? { adminNotes: adminNotes.trim() } : {}),
            })
          : await rejectDoctorVerificationRequest(fetchWithAuth, selectedOperatorId, {
              reason: rejectReason.trim(),
              ...(adminNotes.trim() ? { adminNotes: adminNotes.trim() } : {}),
            });

      if (!result.ok) {
        setActionError(result.message);
        setIsConflict(result.status === 409);
        onNotice({ type: "error", message: result.message });
        // Reconcile stale queue and detail state after a conflict or failed review.
        if (result.status === 409 || result.status === 404) {
          refreshAll();
          setDetailReloadTick((tick) => tick + 1);
        }
        return;
      }

      setDetail(result.data);
      setModalMode("detail");
      setAdminNotes("");
      setRejectReason("");
      onNotice({
        type: "success",
        message: `${result.data.operator.name}'s professional profile has been ${
          kind === "approve" ? "approved" : "rejected"
        }.`,
      });
      refreshAll();
      closeModal();
    } finally {
      setIsReviewing(false);
    }
  }

  const reviewSnapshot = detail ? getReviewSnapshot(detail) : null;
  const supportingDocumentUrl = getSafeHttpsDocumentUrl(
    reviewSnapshot?.bmdcCredentials?.supportingDocumentUrl,
  );
  const hasSubmittedDocument = Boolean(
    reviewSnapshot?.bmdcCredentials?.supportingDocumentUrl,
  );
  const canReview = detail?.verificationStatus === "PENDING";
  const currentStatus = detail?.verificationStatus;
  const currentStatusBadge = currentStatus
    ? STATUS_BADGE_CLASSES[currentStatus]
    : "";

  return (
    <section className="rounded-2xl border border-[#e3eaf6] bg-white p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-[17px] font-extrabold text-navy">
            Doctor Verifications
          </h2>
          <p className="mt-1 text-[13px] text-slate-ink">
            Review submitted doctor professional profiles and BMDC credentials.
            This workflow is separate from operator account approvals.
          </p>
        </div>
        <button
          type="button"
          onClick={refreshAll}
          disabled={isLoading || isReviewing}
          className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#dce6f7] bg-[#f8faff] px-3.5 py-2 text-[12.5px] font-bold text-navy transition-colors hover:bg-[#eef4ff] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            size={14}
            className={isLoading ? "animate-spin" : undefined}
            aria-hidden="true"
          />
          Refresh
        </button>
      </div>

      {/* Status tabs + search */}
      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Filter doctor verifications by status"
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
                onClick={() => selectStatusTab(status)}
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
            onChange={(event) => setSearchInput(event.currentTarget.value)}
            placeholder="Search by doctor name or email…"
            aria-label="Search doctor verifications by name or email"
            className="w-full rounded-xl border border-[#dce6f7] bg-[#f8faff] py-2 pl-10 pr-9 text-[13px] font-medium text-navy placeholder:text-[#8697b3] focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15"
          />
          {searchInput.length > 0 && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              aria-label="Clear verification search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-[#7c94bd] hover:text-navy"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Queue */}
      <div className="mt-5">
        {isLoading ? (
          <div
            aria-busy="true"
            className="flex items-center justify-center gap-2.5 rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] px-5 py-14 text-[13px] font-medium text-slate-ink"
          >
            <Loader2 size={18} className="animate-spin text-primary" aria-hidden="true" />
            Loading {statusFilter.toLowerCase()} doctor verifications…
          </div>
        ) : queueError ? (
          <div className="rounded-xl border border-[#f1b8c2] bg-[#fff1f3] px-5 py-10 text-center">
            <AlertCircle size={28} className="mx-auto text-[#c93855]" aria-hidden="true" />
            <p className="mt-3 text-[14px] font-bold text-[#98263d]">
              Could not load doctor verifications
            </p>
            <p className="mt-1 text-[12.5px] text-[#98263d]/90">{queueError}</p>
            <button
              type="button"
              onClick={refreshAll}
              className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e3a3b0] bg-white px-4 py-2 text-[12.5px] font-bold text-[#98263d] hover:bg-[#fff7f8]"
            >
              <RefreshCw size={14} aria-hidden="true" />
              Try again
            </button>
          </div>
        ) : verifications.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] px-5 py-14 text-center">
            <ShieldCheck size={30} className="mx-auto text-[#7c94bd]" aria-hidden="true" />
            <p className="mt-3 text-[14px] font-bold text-navy">
              {debouncedSearch
                ? `No ${statusFilter.toLowerCase()} verifications match "${debouncedSearch}"`
                : `No ${statusFilter.toLowerCase()} doctor verifications found`}
            </p>
            <p className="mt-1 text-[12.5px] text-slate-ink">
              Only operators who have created a professional profile appear in this queue.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#e3eaf6]">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead className="bg-[#f8faff] text-[11px] font-bold uppercase tracking-wide text-slate-ink">
                <tr>
                  <th className="px-4 py-3">Doctor</th>
                  <th className="px-4 py-3">Designation</th>
                  <th className="px-4 py-3">BMDC</th>
                  <th className="px-4 py-3">Document</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf2fb] text-[13px]">
                {verifications.map((item) => (
                  <tr
                    key={item.operatorId}
                    className="transition-colors hover:bg-[#fafcff]"
                  >
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-navy">{item.name}</p>
                      <p className="truncate text-[12px] text-slate-ink">
                        {item.email}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-[12px] font-medium text-navy">
                      {item.designation ?? "—"}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11.5px] text-slate-ink">
                      {item.bmdcRegistrationNumber ?? "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      {item.hasSupportingDocument ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#cfe0ff] bg-[#eef4ff] px-2.5 py-0.5 text-[10.5px] font-bold text-[#174ca7]">
                          <FileText size={11} aria-hidden="true" />
                          Attached
                        </span>
                      ) : (
                        <span className="text-[12px] text-slate-ink/70">None</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_BADGE_CLASSES[item.verificationStatus]}`}
                      >
                        {item.verificationStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-[12px] text-slate-ink">
                      {formatDate(item.submittedAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={isReviewing}
                        onClick={() => openReview(item.operatorId)}
                        className="cursor-pointer rounded-lg border border-[#d6e4ff] bg-[#eef4ff] px-3 py-1.5 text-[11.5px] font-bold text-primary transition-colors hover:bg-[#dfeaff] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {!isLoading && !queueError && pagination.total > 0 && (
        <div className="mt-4 flex flex-col items-center justify-between gap-3 border-t border-[#edf2fb] pt-4 sm:flex-row">
          <p className="text-[12px] font-medium text-slate-ink">
            Showing page <strong className="text-navy">{pagination.page}</strong> of{" "}
            <strong className="text-navy">{pagination.totalPages}</strong> (
            <strong className="text-navy">{pagination.total}</strong>{" "}
            {pagination.total === 1 ? "verification" : "verifications"})
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!pagination.hasPrevPage || isLoading}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#dce6f7] bg-white px-3 py-1.5 text-[12px] font-bold text-navy transition-colors hover:bg-[#f4f7fc] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft size={14} aria-hidden="true" />
              Previous
            </button>
            <button
              type="button"
              disabled={!pagination.hasNextPage || isLoading}
              onClick={() => setPage((prev) => prev + 1)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#dce6f7] bg-white px-3 py-1.5 text-[12px] font-bold text-navy transition-colors hover:bg-[#f4f7fc] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Detail / review modal */}
      {selectedOperatorId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="doctor-verification-modal-title"
        >
          <div
            className="fixed inset-0 bg-[#091e5c]/50 backdrop-blur-[1px]"
            aria-hidden="true"
            onClick={closeModal}
          />
          <div className="relative z-10 flex max-h-[88vh] w-full max-w-[760px] flex-col rounded-2xl border border-[#e3eaf6] bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#edf2fb] px-6 py-4">
              <div>
                <h3
                  id="doctor-verification-modal-title"
                  className="text-[16px] font-extrabold text-navy"
                >
                  {modalMode === "approve-confirm"
                    ? "Approve professional profile?"
                    : modalMode === "reject-confirm"
                      ? "Reject professional profile?"
                      : "Doctor Verification Review"}
                </h3>
                {detail && (
                  <p className="mt-0.5 text-[12px] text-slate-ink">
                    {detail.operator.name} · {detail.operator.email}
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={isReviewing}
                onClick={closeModal}
                aria-label="Close verification review"
                className="shrink-0 cursor-pointer rounded-lg p-1.5 text-slate-ink hover:bg-[#f4f7fc] disabled:opacity-60"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {isLoadingDetail ? (
                <div
                  aria-busy="true"
                  className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] px-5 py-14 text-[13px] font-medium text-slate-ink"
                >
                  <Loader2 size={18} className="animate-spin text-primary" aria-hidden="true" />
                  Loading verification detail…
                </div>
              ) : detailError && !detail ? (
                <div className="rounded-xl border border-[#f1b8c2] bg-[#fff1f3] px-5 py-8 text-center">
                  <AlertCircle size={26} className="mx-auto text-[#c93855]" aria-hidden="true" />
                  <p className="mt-3 text-[13.5px] font-bold text-[#98263d]">
                    Could not load verification detail
                  </p>
                  <p className="mt-1 text-[12.5px] text-[#98263d]/90">{detailError}</p>
                  <button
                    type="button"
                    onClick={() => setDetailReloadTick((tick) => tick + 1)}
                    className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e3a3b0] bg-white px-4 py-2 text-[12.5px] font-bold text-[#98263d] hover:bg-[#fff7f8]"
                  >
                    <RefreshCw size={14} aria-hidden="true" />
                    Try again
                  </button>
                </div>
              ) : (
                detail &&
                reviewSnapshot && (
                  <div className="space-y-5">
                    {/* Operator + status overview */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e8eef8] bg-[#f9fbff] p-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${currentStatusBadge}`}
                          >
                            {currentStatus}
                          </span>
                          <span className="text-[11.5px] font-semibold text-slate-ink">
                            Account approval: {detail.operator.operatorApprovalStatus}
                          </span>
                        </div>
                        <p className="text-[12px] font-medium text-slate-ink">
                          Active account: {detail.operator.isActive ? "Yes" : "No"}
                          {detail.reviewedBy ? ` · Reviewed by ${detail.reviewedBy}` : ""}
                        </p>
                        <div className="flex flex-wrap gap-3 pt-1 text-[11.5px] font-medium text-[#64748b]">
                          <span className="inline-flex items-center gap-1">
                            <Clock size={12} aria-hidden="true" />
                            Submitted: {formatDate(detail.submittedAt)}
                          </span>
                          <span>Reviewed: {formatDate(detail.reviewedAt)}</span>
                          <span>Approved: {formatDate(detail.approvedAt)}</span>
                        </div>
                      </div>
                      {detail.hasApprovedPublicProfile && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                          <BadgeCheck size={12} aria-hidden="true" />
                          Has approved public profile
                        </span>
                      )}
                    </div>

                    {detail.rejectionReason && (
                      <div
                        role="alert"
                        className="rounded-xl border border-[#f1b8c2] bg-[#fff1f3] px-4 py-3 text-[12.5px] font-medium text-[#98263d]"
                      >
                        <p className="font-extrabold">Previous rejection reason</p>
                        <p className="mt-0.5 leading-relaxed">{detail.rejectionReason}</p>
                      </div>
                    )}

                    {detail.adminNotes && (
                      <div className="rounded-xl border border-[#dce6f7] bg-[#f8faff] px-4 py-3 text-[12.5px] font-medium text-navy">
                        <p className="font-extrabold">Admin notes</p>
                        <p className="mt-0.5 leading-relaxed">{detail.adminNotes}</p>
                      </div>
                    )}

                    {modalMode === "detail" ? (
                      <>
                        {/* Submitted professional information */}
                        <ReviewGroup
                          title="Submitted Professional Information"
                          icon={Stethoscope}
                        >
                          <InfoGrid
                            items={[
                              { label: "Designation", value: reviewSnapshot.designation },
                              {
                                label: "Years of Experience",
                                value:
                                  reviewSnapshot.yearsOfExperience !== undefined
                                    ? String(reviewSnapshot.yearsOfExperience)
                                    : undefined,
                              },
                              {
                                label: "Specialties",
                                value: reviewSnapshot.specialties?.join(", "),
                              },
                              {
                                label: "Conditions Treated",
                                value: reviewSnapshot.conditionsTreated?.join(", "),
                              },
                              {
                                label: "Languages",
                                value: reviewSnapshot.languages?.join(", "),
                              },
                            ]}
                          />
                          <div className="mt-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#58698b]">
                              Biography
                            </p>
                            <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-navy">
                              {reviewSnapshot.biography ?? "—"}
                            </p>
                          </div>
                        </ReviewGroup>

                        {/* Education & certifications */}
                        <ReviewGroup
                          title="Education & Certifications"
                          icon={GraduationCap}
                        >
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#58698b]">
                            Education
                          </p>
                          {reviewSnapshot.education && reviewSnapshot.education.length > 0 ? (
                            <ul className="mt-1.5 space-y-1.5 text-[12.5px] text-navy">
                              {reviewSnapshot.education.map((entry, index) => (
                                <li
                                  key={`edu-${index}`}
                                  className="rounded-lg border border-[#e8eef8] bg-[#f9fbff] px-3 py-2"
                                >
                                  <span className="font-bold">{entry.degrees}</span> —{" "}
                                  {entry.institution} ({entry.passingYear})
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mt-1 text-[12.5px] text-slate-ink">None provided</p>
                          )}

                          <p className="mt-4 text-[11px] font-semibold uppercase tracking-wide text-[#58698b]">
                            Certifications
                          </p>
                          {reviewSnapshot.certifications &&
                          reviewSnapshot.certifications.length > 0 ? (
                            <ul className="mt-1.5 space-y-1.5 text-[12.5px] text-navy">
                              {reviewSnapshot.certifications.map((entry, index) => (
                                <li
                                  key={`cert-${index}`}
                                  className="rounded-lg border border-[#e8eef8] bg-[#f9fbff] px-3 py-2"
                                >
                                  <span className="font-bold">{entry.certificationName}</span> —{" "}
                                  {entry.issuingAuthority} ({entry.issueYear})
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mt-1 text-[12.5px] text-slate-ink">None provided</p>
                          )}
                        </ReviewGroup>

                        {/* BMDC + supporting document (private, admin-only) */}
                        <ReviewGroup title="BMDC Registration" icon={ShieldCheck}>
                          <InfoGrid
                            items={[
                              {
                                label: "Registration Number",
                                value: reviewSnapshot.bmdcCredentials?.registrationNumber,
                              },
                            ]}
                          />
                          <div className="mt-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#58698b]">
                              Supporting Document (Private)
                            </p>
                            {supportingDocumentUrl ? (
                              <a
                                href={supportingDocumentUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                referrerPolicy="no-referrer"
                                className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-[#cfe0ff] bg-[#eef4ff] px-3 py-2 text-[12.5px] font-bold text-[#174ca7] transition-colors hover:bg-[#dfeaff]"
                              >
                                <ExternalLink size={13} aria-hidden="true" />
                                View supporting document
                              </a>
                            ) : (
                              <p className="mt-1 text-[12.5px] text-slate-ink">
                                {hasSubmittedDocument
                                  ? "Document link is unavailable or not a valid HTTPS URL."
                                  : "No supporting document provided."}
                              </p>
                            )}
                          </div>
                        </ReviewGroup>

                        {/* Hospital & consultation */}
                        <ReviewGroup title="Hospital & Consultation Details" icon={Building2}>
                          <InfoGrid
                            items={[
                              {
                                label: "Hospital Name",
                                value: reviewSnapshot.hospitalInfo?.hospitalName,
                              },
                              {
                                label: "Hospital Address",
                                value: reviewSnapshot.hospitalInfo?.hospitalAddress,
                              },
                              {
                                label: "Position",
                                value: reviewSnapshot.hospitalInfo?.position,
                              },
                              {
                                label: "Display Fee",
                                value:
                                  reviewSnapshot.consultationInfo?.consultationFeeMinorUnits !==
                                  undefined
                                    ? formatConsultationFee(
                                        reviewSnapshot.consultationInfo.consultationFeeMinorUnits,
                                        (reviewSnapshot.consultationInfo
                                          .consultationCurrency ?? "BDT") as SupportedCurrency,
                                      )
                                    : undefined,
                              },
                              {
                                label: "Duration",
                                value:
                                  reviewSnapshot.consultationInfo?.consultationDuration !==
                                  undefined
                                    ? `${reviewSnapshot.consultationInfo.consultationDuration} min`
                                    : undefined,
                              },
                              {
                                label: "Modes",
                                value: reviewSnapshot.consultationInfo?.consultationModes
                                  ?.map((mode: ConsultationMode) =>
                                    formatConsultationModeLabel(mode),
                                  )
                                  .join(" & "),
                              },
                            ]}
                          />
                        </ReviewGroup>

                        {detail.approvedPublicProfile && (
                          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-[12.5px] font-medium text-emerald-900">
                            <p className="font-extrabold">Currently published public profile</p>
                            <p className="mt-0.5">
                              {detail.approvedPublicProfile.designation ?? "Approved profile"}
                              {detail.approvedPublicProfile.verifiedAt
                                ? ` · verified ${formatDate(detail.approvedPublicProfile.verifiedAt)}`
                                : ""}
                            </p>
                          </div>
                        )}
                      </>
                    ) : (
                      /* Confirmation + input view for approve / reject */
                      <div className="space-y-4">
                        <div
                          className={`flex items-start gap-3 rounded-xl border p-4 ${
                            modalMode === "approve-confirm"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                              : "border-[#f1b8c2] bg-[#fff1f3] text-[#98263d]"
                          }`}
                        >
                          {modalMode === "approve-confirm" ? (
                            <CheckCircle2 size={19} className="mt-0.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <AlertTriangle size={19} className="mt-0.5 shrink-0" aria-hidden="true" />
                          )}
                          <p className="text-[12.5px] leading-relaxed">
                            {modalMode === "approve-confirm"
                              ? `Approving publishes ${detail.operator.name}'s submitted professional profile snapshot to public doctor pages. Private supporting documents are never published.`
                              : `Rejecting marks ${detail.operator.name}'s professional profile as REJECTED and sends the reason back for revision. Any previously approved public profile stays published.`}
                          </p>
                        </div>

                        {modalMode === "reject-confirm" && (
                          <div>
                            <label
                              htmlFor="doctor-verification-reject-reason"
                              className="mb-1.5 block text-[12px] font-bold text-navy"
                            >
                              Rejection reason * (minimum 5 characters)
                            </label>
                            <textarea
                              id="doctor-verification-reject-reason"
                              rows={3}
                              maxLength={1000}
                              value={rejectReason}
                              disabled={isReviewing}
                              onChange={(event) => {
                                setRejectReason(event.currentTarget.value);
                                if (actionError) setActionError(null);
                              }}
                              placeholder="Explain what needs to be corrected…"
                              className="w-full rounded-lg border border-[#d6e2f5] bg-white px-3 py-2 text-[13px] font-medium text-navy outline-none placeholder:text-[#8697b3] focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-[#f4f7fc]"
                            />
                          </div>
                        )}

                        <div>
                          <label
                            htmlFor="doctor-verification-admin-notes"
                            className="mb-1.5 block text-[12px] font-bold text-navy"
                          >
                            Admin notes (optional, internal)
                          </label>
                          <textarea
                            id="doctor-verification-admin-notes"
                            rows={3}
                            maxLength={1000}
                            value={adminNotes}
                            disabled={isReviewing}
                            onChange={(event) => setAdminNotes(event.currentTarget.value)}
                            placeholder="Internal notes for the audit trail…"
                            className="w-full rounded-lg border border-[#d6e2f5] bg-white px-3 py-2 text-[13px] font-medium text-navy outline-none placeholder:text-[#8697b3] focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-[#f4f7fc]"
                          />
                        </div>

                        {actionError && (
                          <div
                            role="alert"
                            className="rounded-xl border border-[#f1b8c2] bg-[#fff1f3] px-4 py-3 text-[12.5px] font-semibold text-[#98263d]"
                          >
                            <p>{actionError}</p>
                            {isConflict && (
                              <p className="mt-1 font-medium">
                                The queue and detail have been refreshed. Close and reopen the
                                review to see the latest status.
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              )}
            </div>

            {detail && !isLoadingDetail && (
              <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#edf2fb] px-6 py-4">
                {modalMode === "detail" ? (
                  <>
                    <button
                      type="button"
                      disabled={isReviewing}
                      onClick={closeModal}
                      className="cursor-pointer rounded-xl border border-[#dce6f7] bg-white px-4 py-2 text-[12.5px] font-bold text-navy transition-colors hover:bg-[#f4f7fc] disabled:opacity-60"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      disabled={isReviewing || !canReview}
                      onClick={() => {
                        setActionError(null);
                        setIsConflict(false);
                        setModalMode("reject-confirm");
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#f1b8c2] bg-[#fff1f3] px-4 py-2 text-[12.5px] font-bold text-[#98263d] transition-colors hover:bg-[#ffe4e8] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <XCircle size={14} aria-hidden="true" />
                      Reject
                    </button>
                    <button
                      type="button"
                      disabled={isReviewing || !canReview}
                      onClick={() => {
                        setActionError(null);
                        setIsConflict(false);
                        setModalMode("approve-confirm");
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-[12.5px] font-bold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <CheckCircle2 size={14} aria-hidden="true" />
                      Approve
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={isReviewing}
                      onClick={() => {
                        setActionError(null);
                        setIsConflict(false);
                        setModalMode("detail");
                      }}
                      className="cursor-pointer rounded-xl border border-[#dce6f7] bg-white px-4 py-2 text-[12.5px] font-bold text-navy transition-colors hover:bg-[#f4f7fc] disabled:opacity-60"
                    >
                      Back to details
                    </button>
                    <button
                      type="button"
                      disabled={isReviewing}
                      onClick={() =>
                        void handleMutation(
                          modalMode === "approve-confirm" ? "approve" : "reject",
                        )
                      }
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] font-bold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                        modalMode === "approve-confirm"
                          ? "bg-emerald-600 hover:bg-emerald-700"
                          : "bg-[#c93855] hover:bg-[#a92c46]"
                      }`}
                    >
                      {isReviewing && (
                        <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                      )}
                      {modalMode === "approve-confirm"
                        ? "Confirm Approval"
                        : "Confirm Rejection"}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function ReviewGroup({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof Stethoscope;
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-[#e3eaf6] bg-white p-4">
      <h4 className="mb-3 flex items-center gap-2 text-[13.5px] font-extrabold text-navy">
        <span className="flex size-7 items-center justify-center rounded-lg bg-[#edf3ff] text-primary">
          <Icon size={14} aria-hidden="true" />
        </span>
        {title}
      </h4>
      {children}
    </div>
  );
}

function InfoGrid({
  items,
}: {
  items: ReadonlyArray<{ label: string; value: string | undefined }>;
}) {
  const filled = items.filter((item) => item.value && item.value.trim().length > 0);
  if (filled.length === 0) {
    return <p className="text-[12.5px] text-slate-ink">None provided</p>;
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {filled.map((item) => (
        <div
          key={item.label}
          className="rounded-lg border border-[#e8eef8] bg-[#f9fbff] px-3 py-2"
        >
          <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#58698b]">
            {item.label}
          </p>
          <p className="mt-0.5 text-[12.5px] font-bold text-navy">{item.value}</p>
        </div>
      ))}
    </div>
  );
}
