"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  fetchPublicDepartmentsRequest,
  type DoctorDepartmentRef,
  type PublicDepartment,
} from "@/lib/doctor-directory";
import { getMyProfileRequest, updateMyDepartmentRequest } from "@/lib/profile";

export default function OperatorDepartmentSection() {
  const { fetchWithAuth, refreshSession } = useAuth();
  const [currentDepartment, setCurrentDepartment] = useState<
    DoctorDepartmentRef | undefined
  >(undefined);
  const [departments, setDepartments] = useState<PublicDepartment[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const [profileRes, departmentsRes] = await Promise.all([
          getMyProfileRequest(fetchWithAuth, controller.signal),
          fetchPublicDepartmentsRequest(controller.signal),
        ]);

        if (controller.signal.aborted) {
          return;
        }

        if (!profileRes.ok) {
          setLoadError(profileRes.message);
          setIsLoading(false);
          return;
        }

        if (!departmentsRes.ok) {
          setCurrentDepartment(profileRes.data.department);
          setLoadError(departmentsRes.message);
          setIsLoading(false);
          return;
        }

        setCurrentDepartment(profileRes.data.department);
        setSelectedId(profileRes.data.department?.id ?? "");
        setDepartments(departmentsRes.data.departments);
        setIsEditing(!profileRes.data.department);
        setLoadError(null);
        setIsLoading(false);
      } catch (error) {
        if (
          controller.signal.aborted ||
          (error instanceof DOMException && error.name === "AbortError")
        ) {
          return;
        }
        setLoadError("Could not load your department settings from the server.");
        setIsLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [fetchWithAuth, reloadTick]);

  function handleRetry() {
    setIsLoading(true);
    setLoadError(null);
    setFeedback(null);
    setReloadTick((tick) => tick + 1);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedId) {
      setFeedback({
        type: "error",
        message: "Please select a medical department.",
      });
      return;
    }

    setIsSaving(true);
    setFeedback(null);
    const result = await updateMyDepartmentRequest(fetchWithAuth, selectedId);
    setIsSaving(false);

    if (!result.ok) {
      setFeedback({ type: "error", message: result.message });
      return;
    }

    setCurrentDepartment(result.data.department);
    setSelectedId(result.data.department?.id ?? "");
    setIsEditing(false);
    setFeedback({
      type: "success",
      message: `Medical department saved as ${result.data.department?.name ?? "selected department"}.`,
    });
    await refreshSession();
  }

  return (
    <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4 sm:col-span-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-ink">
            <Building2 size={14} className="text-primary" aria-hidden="true" />
            Medical Department
          </dt>
          <dd className="mt-1 text-[14px] font-bold text-navy">
            {isLoading
              ? "Loading…"
              : currentDepartment
                ? currentDepartment.name
                : "Not assigned yet"}
          </dd>
        </div>

        {!isLoading && !loadError && currentDepartment && !isEditing && (
          <button
            type="button"
            onClick={() => {
              setSelectedId(currentDepartment.id);
              setFeedback(null);
              setIsEditing(true);
            }}
            className="cursor-pointer rounded-lg border border-[#d6e2f5] bg-white px-3 py-1.5 text-[12px] font-bold text-primary transition-colors hover:bg-[#eef4ff]"
          >
            Change
          </button>
        )}
      </div>

      {loadError && (
        <div
          role="alert"
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#f1b8c2] bg-[#fff5f6] px-3 py-2 text-[12px] font-medium text-[#98263d]"
        >
          <span className="inline-flex items-center gap-1.5">
            <AlertCircle size={14} className="shrink-0" aria-hidden="true" />
            {loadError}
          </span>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#e7a7b3] bg-white px-2.5 py-1 text-[11px] font-bold text-[#98263d] hover:bg-[#ffeef0]"
          >
            <RefreshCw size={12} aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {!isLoading && !loadError && isEditing && (
        <form onSubmit={handleSubmit} className="mt-3 space-y-2.5">
          {!currentDepartment && (
            <p className="text-[12px] font-medium text-amber-800">
              Select your medical department so patients can find you in the right specialty filter.
            </p>
          )}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label htmlFor="operator-profile-department" className="sr-only">
              Medical Department
            </label>
            <select
              id="operator-profile-department"
              value={selectedId}
              onChange={(event) => {
                setSelectedId(event.currentTarget.value);
                if (feedback) setFeedback(null);
              }}
              className="min-w-0 flex-1 rounded-lg border border-[#d6e2f5] bg-white px-3 py-2 text-[13px] font-medium text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            >
              <option value="">Select medical department</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={isSaving || departments.length === 0}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-[12.5px] font-bold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving ? (
                  <>
                    <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                    Saving…
                  </>
                ) : (
                  "Save Department"
                )}
              </button>
              {currentDepartment && (
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setFeedback(null);
                  }}
                  className="cursor-pointer rounded-lg border border-[#d6e2f5] bg-white px-3 py-2 text-[12.5px] font-bold text-slate-ink hover:bg-[#f2f6ff]"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
          {departments.length === 0 && (
            <p className="text-[11.5px] font-medium text-amber-800">
              No active departments returned by the server yet.
            </p>
          )}
        </form>
      )}

      {feedback && (
        <p
          role={feedback.type === "error" ? "alert" : "status"}
          className={`mt-2.5 flex items-center gap-1.5 text-[12px] font-semibold ${
            feedback.type === "success" ? "text-emerald-700" : "text-[#98263d]"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 size={14} className="shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle size={14} className="shrink-0" aria-hidden="true" />
          )}
          {feedback.message}
        </p>
      )}
    </div>
  );
}
