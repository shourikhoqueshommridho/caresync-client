"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Loader2,
  Plus,
  Power,
  RefreshCw,
  Search,
} from "lucide-react";
import {
  createAdminDepartmentRequest,
  deactivateAdminDepartmentRequest,
  listAdminDepartmentsRequest,
  updateAdminDepartmentRequest,
  type AdminDepartmentRecord,
  type AuthFetchFn,
} from "@/lib/admin";

type AdminDepartmentsSectionProps = {
  fetchWithAuth: AuthFetchFn;
  onNotice: (notice: { type: "success" | "error"; message: string }) => void;
};

export default function AdminDepartmentsSection({
  fetchWithAuth,
  onNotice,
}: AdminDepartmentsSectionProps) {
  const [departments, setDepartments] = useState<AdminDepartmentRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  const [nameInput, setNameInput] = useState("");
  const [slugInput, setSlugInput] = useState("");
  const [descriptionInput, setDescriptionInput] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadDepartments = useCallback(async () => {
    const result = await listAdminDepartmentsRequest(fetchWithAuth, {
      limit: 100,
      includeInactive: true,
    });

    if (!result.ok) {
      setErrorMessage(result.message);
      setIsLoading(false);
      return;
    }

    setDepartments(result.data.departments);
    setErrorMessage(null);
    setIsLoading(false);
  }, [fetchWithAuth]);

  useEffect(() => {
    let active = true;
    async function run() {
      const result = await listAdminDepartmentsRequest(fetchWithAuth, {
        limit: 100,
        includeInactive: true,
      });
      if (!active) return;

      if (!result.ok) {
        setErrorMessage(result.message);
        setIsLoading(false);
        return;
      }

      setDepartments(result.data.departments);
      setErrorMessage(null);
      setIsLoading(false);
    }

    void run();
    return () => {
      active = false;
    };
  }, [fetchWithAuth, reloadTick]);

  function handleRefresh() {
    setIsLoading(true);
    setErrorMessage(null);
    setReloadTick((tick) => tick + 1);
  }

  async function handleCreateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = nameInput.trim();
    const trimmedSlug = slugInput.trim().toLowerCase();
    const trimmedDescription = descriptionInput.trim();

    if (trimmedName.length < 2) {
      setFormError("Department name must be at least 2 characters.");
      return;
    }
    if (trimmedSlug.length > 0 && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(trimmedSlug)) {
      setFormError("Slug must contain lowercase letters, numbers, and single hyphens.");
      return;
    }
    if (trimmedDescription.length < 10) {
      setFormError("Description must be at least 10 characters.");
      return;
    }

    setFormError(null);
    setIsCreating(true);
    const result = await createAdminDepartmentRequest(fetchWithAuth, {
      name: trimmedName,
      description: trimmedDescription,
      ...(trimmedSlug.length > 0 ? { slug: trimmedSlug } : {}),
    });
    setIsCreating(false);

    if (!result.ok) {
      setFormError(result.message);
      onNotice({ type: "error", message: result.message });
      return;
    }

    setNameInput("");
    setSlugInput("");
    setDescriptionInput("");
    onNotice({
      type: "success",
      message: `Department "${result.data.department.name}" created successfully.`,
    });
    await loadDepartments();
  }

  async function handleToggleActive(department: AdminDepartmentRecord) {
    setBusyId(department.id);
    const result = department.isActive
      ? await deactivateAdminDepartmentRequest(fetchWithAuth, department.id)
      : await updateAdminDepartmentRequest(fetchWithAuth, department.id, {
          isActive: true,
        });
    setBusyId(null);

    if (!result.ok) {
      onNotice({ type: "error", message: result.message });
      return;
    }

    onNotice({
      type: "success",
      message: result.data.department.isActive
        ? `Department "${result.data.department.name}" is now active.`
        : `Department "${result.data.department.name}" has been deactivated.`,
    });
    await loadDepartments();
  }

  const normalizedQuery = searchInput.trim().toLowerCase();
  const visibleDepartments = normalizedQuery
    ? departments.filter(
        (dept) =>
          dept.name.toLowerCase().includes(normalizedQuery) ||
          dept.slug.toLowerCase().includes(normalizedQuery) ||
          dept.description.toLowerCase().includes(normalizedQuery),
      )
    : departments;

  const activeCount = departments.filter((dept) => dept.isActive).length;

  return (
    <section className="space-y-6 rounded-2xl border border-[#e3eaf6] bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-extrabold text-navy">Department Management</h2>
          <p className="mt-1 text-[13px] text-slate-ink">
            Create, activate, and deactivate medical departments connected live to `/api/admin/departments`.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-[#dce6f7] bg-[#f8faff] px-3 py-1 text-[12px] font-bold text-slate-ink">
            {activeCount} active / {departments.length} total
          </span>
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#d6e2f5] bg-white px-3 py-1.5 text-[12px] font-bold text-navy transition-colors hover:bg-[#f2f6ff] focus-visible:outline"
          >
            <RefreshCw size={13} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      <form
        onSubmit={handleCreateSubmit}
        noValidate
        className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-4"
      >
        <h3 className="flex items-center gap-1.5 text-[13px] font-extrabold text-navy">
          <Plus size={15} className="text-primary" aria-hidden="true" />
          Add New Department
        </h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="admin-dept-name" className="mb-1 block text-[11px] font-bold text-navy">
              Name
            </label>
            <input
              id="admin-dept-name"
              type="text"
              value={nameInput}
              onChange={(event) => {
                setNameInput(event.currentTarget.value);
                if (formError) setFormError(null);
              }}
              placeholder="e.g. Cardiology"
              className="w-full rounded-lg border border-[#d6e2f5] bg-white px-3 py-2 text-[13px] text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </div>
          <div>
            <label htmlFor="admin-dept-slug" className="mb-1 block text-[11px] font-bold text-navy">
              Slug (optional)
            </label>
            <input
              id="admin-dept-slug"
              type="text"
              value={slugInput}
              onChange={(event) => {
                setSlugInput(event.currentTarget.value);
                if (formError) setFormError(null);
              }}
              placeholder="e.g. cardiology"
              className="w-full rounded-lg border border-[#d6e2f5] bg-white px-3 py-2 text-[13px] text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </div>
          <div className="sm:col-span-2">
            <label
              htmlFor="admin-dept-description"
              className="mb-1 block text-[11px] font-bold text-navy"
            >
              Description
            </label>
            <input
              id="admin-dept-description"
              type="text"
              value={descriptionInput}
              onChange={(event) => {
                setDescriptionInput(event.currentTarget.value);
                if (formError) setFormError(null);
              }}
              placeholder="At least 10 characters describing the department"
              className="w-full rounded-lg border border-[#d6e2f5] bg-white px-3 py-2 text-[13px] text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </div>
        </div>

        {formError && (
          <p role="alert" className="mt-2.5 flex items-center gap-1.5 text-[12px] font-semibold text-[#98263d]">
            <AlertCircle size={14} className="shrink-0" aria-hidden="true" />
            {formError}
          </p>
        )}

        <div className="mt-3 flex justify-end">
          <button
            type="submit"
            disabled={isCreating}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-[12.5px] font-bold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isCreating ? (
              <>
                <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                Creating…
              </>
            ) : (
              <>
                <Plus size={14} aria-hidden="true" />
                Create Department
              </>
            )}
          </button>
        </div>
      </form>

      <div className="flex items-center gap-2 rounded-lg border border-[#d6e2f5] bg-white px-3 py-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
        <Search size={15} className="shrink-0 text-slate-ink/60" aria-hidden="true" />
        <label htmlFor="admin-dept-search" className="sr-only">
          Search departments
        </label>
        <input
          id="admin-dept-search"
          type="search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.currentTarget.value)}
          placeholder="Search departments by name, slug, or description…"
          className="min-w-0 flex-1 bg-transparent text-[13px] text-navy outline-none"
        />
      </div>

      {isLoading ? (
        <div className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] px-5 py-10 text-center text-[13px] font-semibold text-slate-ink">
          Loading departments…
        </div>
      ) : errorMessage ? (
        <div
          role="alert"
          className="rounded-xl border border-[#f1b8c2] bg-[#fff5f6] px-5 py-8 text-center"
        >
          <AlertCircle size={24} className="mx-auto text-[#c93855]" aria-hidden="true" />
          <p className="mt-2 text-[13px] font-bold text-[#98263d]">{errorMessage}</p>
          <button
            type="button"
            onClick={handleRefresh}
            className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-4 py-1.5 text-[12px] font-bold text-white hover:bg-blue-800"
          >
            <RefreshCw size={13} aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : visibleDepartments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] px-5 py-10 text-center">
          <Building2 size={28} className="mx-auto text-[#7c94bd]" aria-hidden="true" />
          <p className="mt-2 text-[14px] font-bold text-navy">
            {departments.length === 0
              ? "No departments found in the database"
              : "No departments match your search"}
          </p>
          <p className="mt-1 text-[12.5px] text-slate-ink">
            {departments.length === 0
              ? "Run `npm run seed:departments` in caresync-server or create one above."
              : "Try a different keyword or clear your search filter."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#e3eaf6]">
          <table className="w-full min-w-[600px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-[#e3eaf6] bg-[#f8faff] text-[11px] font-bold uppercase tracking-wide text-slate-ink">
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf2fb]">
              {visibleDepartments.map((department) => {
                const isBusy = busyId === department.id;
                return (
                  <tr key={department.id} className="hover:bg-[#fafcff]">
                    <td className="px-4 py-3">
                      <p className="font-bold text-navy">{department.name}</p>
                      <p className="mt-0.5 line-clamp-1 text-[12px] text-slate-ink">
                        {department.description}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] text-slate-ink">
                      {department.slug}
                    </td>
                    <td className="px-4 py-3">
                      {department.isActive ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          <CheckCircle2 size={12} aria-hidden="true" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleToggleActive(department)}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-3 py-1.5 text-[12px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                          department.isActive
                            ? "border-[#f1b8c2] bg-[#fff5f6] text-[#98263d] hover:bg-[#ffe8ec]"
                            : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                        }`}
                      >
                        {isBusy ? (
                          <Loader2 size={12} className="animate-spin" aria-hidden="true" />
                        ) : (
                          <Power size={12} aria-hidden="true" />
                        )}
                        {department.isActive ? "Deactivate" : "Reactivate"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
