"use client";

import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import type { PaginationMeta } from "@/lib/admin";
import {
  DEFAULT_DIRECTORY_LIMIT,
  MAX_FILTER_LENGTH,
  MAX_SEARCH_LENGTH,
  buildDoctorDirectoryQueryString,
  fetchDoctorsRequest,
  fetchPublicDepartmentsRequest,
  isValidFeeInput,
  parseDoctorDirectorySearchParams,
  type DoctorDirectoryParams,
  type DoctorSortValue,
  type PublicDepartment,
  type PublicDoctor,
} from "@/lib/doctor-directory";
import { routes } from "@/lib/routes";
import DepartmentFilterBar, {
  getDepartmentIcon,
  resolveSelectedDepartmentSlug,
  sortDepartmentsForDisplay,
} from "./DepartmentFilterBar";
import DirectoryNavbar from "./DirectoryNavbar";
import SpecialistCard from "./SpecialistCard";
import { sortOptions } from "./directory-data";

type FiltersPanelProps = {
  idPrefix: string;
  department: string;
  departments: PublicDepartment[];
  departmentsLoading: boolean;
  departmentsError: string | null;
  initialCondition: string;
  initialMinFee: string;
  initialMaxFee: string;
  sortBy: DoctorSortValue;
  onDepartmentChange: (department: string) => void;
  onRetryDepartments: () => void;
  onApplyAdvancedFilters: (filters: {
    condition: string | undefined;
    minFee: string | undefined;
    maxFee: string | undefined;
  }) => void;
  onSortChange: (sort: DoctorSortValue) => void;
  onClear: () => void;
};

function FiltersPanel({
  idPrefix,
  department,
  departments,
  departmentsLoading,
  departmentsError,
  initialCondition,
  initialMinFee,
  initialMaxFee,
  sortBy,
  onDepartmentChange,
  onRetryDepartments,
  onApplyAdvancedFilters,
  onSortChange,
  onClear,
}: FiltersPanelProps) {
  const [conditionInput, setConditionInput] = useState(initialCondition);
  const [minFeeInput, setMinFeeInput] = useState(initialMinFee);
  const [maxFeeInput, setMaxFeeInput] = useState(initialMaxFee);
  const [feeError, setFeeError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedMin = minFeeInput.trim();
    const trimmedMax = maxFeeInput.trim();
    const trimmedCondition = conditionInput.trim();

    if (!isValidFeeInput(trimmedMin) || !isValidFeeInput(trimmedMax)) {
      setFeeError("Fees must be non-negative numbers with up to 2 decimal places.");
      return;
    }

    if (
      trimmedMin.length > 0 &&
      trimmedMax.length > 0 &&
      Number.parseFloat(trimmedMax) < Number.parseFloat(trimmedMin)
    ) {
      setFeeError("Maximum fee cannot be less than minimum fee.");
      return;
    }

    setFeeError(null);
    onApplyAdvancedFilters({
      condition: trimmedCondition || undefined,
      minFee: trimmedMin || undefined,
      maxFee: trimmedMax || undefined,
    });
  }

  function handleClear() {
    setConditionInput("");
    setMinFeeInput("");
    setMaxFeeInput("");
    setFeeError(null);
    onClear();
  }

  return (
    <section
      aria-labelledby={`${idPrefix}-filter-heading`}
      className="rounded-xl border border-[#e8edf5] bg-[#f8faff] p-3 sm:p-3.5 lg:rounded-lg lg:p-3"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id={`${idPrefix}-filter-heading`} className="text-[13px] font-extrabold text-[#1c293d]">
          Filter By
        </h2>
        <button
          type="button"
          onClick={handleClear}
          className="cursor-pointer rounded-sm text-[11px] font-bold text-primary transition-colors hover:text-blue-800 focus-visible:outline"
        >
          Clear filters
        </button>
      </div>

      <fieldset className="mt-3 border-t border-[#e5eaf2] pt-3">
        <legend className="mb-2 text-[11px] font-bold text-[#202b3c]">Department</legend>
        {departmentsError ? (
          <div className="space-y-1.5 rounded-md bg-[#fff5f5] px-2 py-1.5 text-[10px] font-medium text-[#98263d]">
            <p>{departmentsError}</p>
            <button
              type="button"
              onClick={onRetryDepartments}
              className="inline-flex cursor-pointer items-center gap-1 font-bold underline underline-offset-2 hover:text-[#7c2538] focus-visible:outline"
            >
              <RefreshCw size={10} aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : (
          <div className="space-y-1.5">
            <label className="flex cursor-pointer items-center gap-2 text-[11px] font-medium text-[#293447]">
              <input
                type="radio"
                name={`${idPrefix}-department`}
                value=""
                checked={department === ""}
                onChange={() => onDepartmentChange("")}
                className="size-3.5 cursor-pointer accent-[#2874ed] focus-visible:outline"
              />
              <span className={department === "" ? "font-bold text-primary" : ""}>
                All Departments
              </span>
            </label>
            {departmentsLoading ? (
              <p className="text-[10px] font-medium text-[#64748b]">Loading departments…</p>
            ) : departments.length === 0 ? (
              <div className="rounded-md border border-[#e8d5a8] bg-[#fffaf0] px-2 py-1.5 text-[10px] font-medium text-[#7c5a10]">
                <p>No active departments available.</p>
                <button
                  type="button"
                  onClick={onRetryDepartments}
                  className="mt-1 inline-flex cursor-pointer items-center gap-1 font-bold underline underline-offset-2 hover:text-[#5c4108] focus-visible:outline"
                >
                  <RefreshCw size={10} aria-hidden="true" />
                  Retry
                </button>
              </div>
            ) : (
              departments.map(({ id, name, slug }) => {
                const Icon = getDepartmentIcon(slug);
                const isSelected = department === slug || department === id;
                return (
                  <label
                    key={id}
                    className="flex cursor-pointer items-center gap-2 text-[11px] font-medium text-[#293447]"
                  >
                    <input
                      type="radio"
                      name={`${idPrefix}-department`}
                      value={slug}
                      checked={isSelected}
                      onChange={() => onDepartmentChange(slug)}
                      className="size-3.5 cursor-pointer accent-[#2874ed] focus-visible:outline"
                    />
                    <Icon
                      size={12}
                      className={`shrink-0 ${isSelected ? "text-primary" : "text-[#64748b]"}`}
                      aria-hidden="true"
                    />
                    <span className={`truncate ${isSelected ? "font-bold text-primary" : ""}`}>
                      {name}
                    </span>
                  </label>
                );
              })
            )}
          </div>
        )}
      </fieldset>

      <form onSubmit={handleSubmit} noValidate className="mt-3 space-y-3 border-t border-[#e5eaf2] pt-3">
        <div>
          <label
            htmlFor={`${idPrefix}-condition`}
            className="mb-1.5 block text-[11px] font-bold text-[#202b3c]"
          >
            Condition / Specialty
          </label>
          <input
            id={`${idPrefix}-condition`}
            type="text"
            maxLength={MAX_FILTER_LENGTH}
            value={conditionInput}
            onChange={(event) => setConditionInput(event.currentTarget.value)}
            placeholder="e.g. Cardiology, Asthma"
            className="w-full rounded-lg border border-[#dbe4f2] bg-white px-2.5 py-1.5 text-[11px] text-navy outline-none placeholder:text-[#7a8597] focus:border-primary focus:ring-2 focus:ring-primary/15"
          />
        </div>

        <fieldset>
          <legend className="mb-1.5 text-[11px] font-bold text-[#202b3c]">Consultation Fee</legend>
          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label htmlFor={`${idPrefix}-min-fee`} className="sr-only">
                Minimum fee
              </label>
              <input
                id={`${idPrefix}-min-fee`}
                type="text"
                inputMode="decimal"
                value={minFeeInput}
                onChange={(event) => {
                  setMinFeeInput(event.currentTarget.value);
                  if (feeError) setFeeError(null);
                }}
                placeholder="Min"
                aria-invalid={Boolean(feeError)}
                className="w-full rounded-lg border border-[#dbe4f2] bg-white px-2 py-1.5 text-[11px] text-navy outline-none placeholder:text-[#7a8597] focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </div>
            <div>
              <label htmlFor={`${idPrefix}-max-fee`} className="sr-only">
                Maximum fee
              </label>
              <input
                id={`${idPrefix}-max-fee`}
                type="text"
                inputMode="decimal"
                value={maxFeeInput}
                onChange={(event) => {
                  setMaxFeeInput(event.currentTarget.value);
                  if (feeError) setFeeError(null);
                }}
                placeholder="Max"
                aria-invalid={Boolean(feeError)}
                className="w-full rounded-lg border border-[#dbe4f2] bg-white px-2 py-1.5 text-[11px] text-navy outline-none placeholder:text-[#7a8597] focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </div>
          </div>
          {feeError && (
            <p role="alert" className="mt-1 text-[10px] font-semibold text-[#98263d]">
              {feeError}
            </p>
          )}
        </fieldset>

        <button
          type="submit"
          className="w-full cursor-pointer rounded-lg bg-[#e8f0fe] px-3 py-1.5 text-[11px] font-bold text-[#174ca7] transition-colors hover:bg-[#d8e6fe] focus-visible:outline"
        >
          Apply Filters
        </button>
      </form>

      <fieldset className="mt-3 border-t border-[#e5eaf2] pt-3">
        <legend className="mb-2 text-[11px] font-bold text-[#202b3c]">Sort By</legend>
        <div className="space-y-1.5">
          {sortOptions.map(({ id, label }) => (
            <label key={id} className="flex cursor-pointer items-center gap-2 text-[11px] font-medium text-[#293447]">
              <input
                type="radio"
                name={`${idPrefix}-sort-by`}
                value={id}
                checked={sortBy === id}
                onChange={() => onSortChange(id)}
                className="size-3.5 cursor-pointer accent-[#2874ed] focus-visible:outline"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
    </section>
  );
}

type SearchControlsProps = {
  initialQuery: string;
  initialLocation: string;
  department: string;
  departments: PublicDepartment[];
  onDepartmentChange: (department: string) => void;
  onClearQuery: () => void;
  onClearLocation: () => void;
  onSubmit: (values: { search: string | undefined; location: string | undefined }) => void;
};

function SearchControls({
  initialQuery,
  initialLocation,
  department,
  departments,
  onDepartmentChange,
  onClearQuery,
  onClearLocation,
  onSubmit,
}: SearchControlsProps) {
  const [query, setQuery] = useState(initialQuery);
  const [location, setLocation] = useState(initialLocation);

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedQuery = query.trim();
    const trimmedLocation = location.trim();
    onSubmit({
      search: trimmedQuery || undefined,
      location: trimmedLocation || undefined,
    });
  }

  return (
    <form
      id="directory-search"
      role="search"
      onSubmit={handleFormSubmit}
      className="grid gap-2 rounded-xl border border-[#e2e8f2] bg-white p-2 shadow-[0_5px_18px_-14px_rgba(9,30,92,0.36)] sm:grid-cols-2 md:grid-cols-[minmax(0,1fr)_150px_140px_82px] md:rounded-lg md:border-0 md:bg-transparent md:p-0 md:shadow-none"
    >
      <label className="flex min-h-[40px] items-center gap-2 rounded-lg border border-[#e0e6ef] bg-white px-3 text-[#69758a] focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 sm:col-span-2 md:col-span-1">
        <Search size={15} className="shrink-0" aria-hidden="true" />
        <span className="sr-only">Search doctors by name, specialty, bio, or location</span>
        <input
          value={query}
          maxLength={MAX_SEARCH_LENGTH}
          onChange={(event) => {
            const nextQuery = event.currentTarget.value;
            setQuery(nextQuery);
            if (nextQuery === "" && initialQuery !== "") {
              onClearQuery();
            }
          }}
          type="search"
          placeholder="Search name, specialty, or city..."
          className="min-w-0 flex-1 bg-transparent text-[12px] text-navy outline-none placeholder:text-[#7a8597]"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              if (initialQuery !== "") {
                onClearQuery();
              }
            }}
            aria-label="Clear search text"
            className="inline-flex size-6 cursor-pointer items-center justify-center rounded-full text-[#76839b] hover:bg-[#edf2fa] focus-visible:outline"
          >
            <X size={13} aria-hidden="true" />
          </button>
        )}
      </label>

      <label className="relative flex min-h-[40px] items-center rounded-lg border border-[#e0e6ef] bg-white px-2.5">
        <span className="sr-only">Department</span>
        <select
          value={department}
          onChange={(event) => onDepartmentChange(event.currentTarget.value)}
          className="w-full cursor-pointer appearance-none bg-transparent pr-4 text-[12px] font-medium text-[#202b3c] outline-none focus-visible:outline"
        >
          <option value="">All Departments</option>
          {departments.map(({ id, name, slug }) => (
            <option key={id} value={slug}>
              {name}
            </option>
          ))}
        </select>
        <ChevronDown
          size={13}
          aria-hidden="true"
          className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[#64748b]"
        />
      </label>

      <label className="flex min-h-[40px] items-center rounded-lg border border-[#e0e6ef] bg-white px-2.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
        <span className="sr-only">Location</span>
        <input
          value={location}
          maxLength={MAX_FILTER_LENGTH}
          onChange={(event) => {
            const nextLocation = event.currentTarget.value;
            setLocation(nextLocation);
            if (nextLocation === "" && initialLocation !== "") {
              onClearLocation();
            }
          }}
          type="text"
          placeholder="City / Location"
          className="min-w-0 flex-1 bg-transparent text-[12px] font-medium text-[#202b3c] outline-none placeholder:text-[#7a8597]"
        />
        {location && (
          <button
            type="button"
            onClick={() => {
              setLocation("");
              if (initialLocation !== "") {
                onClearLocation();
              }
            }}
            aria-label="Clear location"
            className="inline-flex size-5 cursor-pointer items-center justify-center rounded-full text-[#76839b] hover:bg-[#edf2fa] focus-visible:outline"
          >
            <X size={12} aria-hidden="true" />
          </button>
        )}
      </label>

      <button
        type="submit"
        className="min-h-[40px] cursor-pointer rounded-lg bg-primary px-3 text-[13px] font-bold text-white shadow-sm transition-colors hover:bg-blue-800 focus-visible:outline sm:col-span-2 md:col-span-1"
      >
        Search
      </button>
    </form>
  );
}

function SpecialistCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-[#e7edf7] bg-white">
      <div className="aspect-[4/3] w-full animate-pulse bg-[#eaf1fc]" />
      <div className="space-y-2.5 p-3.5">
        <div className="h-4 w-3/4 animate-pulse rounded bg-[#e8effa]" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-[#eef3fb]" />
        <div className="h-3 w-full animate-pulse rounded bg-[#f1f5fc]" />
        <div className="flex justify-between pt-2">
          <div className="h-3 w-20 animate-pulse rounded bg-[#eef3fb]" />
          <div className="h-3 w-14 animate-pulse rounded bg-[#e2ebfa]" />
        </div>
      </div>
      <div className="h-10 animate-pulse border-t border-[#d9e7ff] bg-[#edf3ff]" />
    </div>
  );
}

export default function FindSpecialistsClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const serializedParams = searchParams.toString();

  const activeParams = useMemo<DoctorDirectoryParams>(() => {
    return parseDoctorDirectorySearchParams(new URLSearchParams(serializedParams));
  }, [serializedParams]);

  const [departments, setDepartments] = useState<PublicDepartment[]>([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);
  const [departmentsError, setDepartmentsError] = useState<string | null>(null);
  const [departmentsRetryCount, setDepartmentsRetryCount] = useState(0);

  const [doctors, setDoctors] = useState<PublicDoctor[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: activeParams.page,
    limit: activeParams.limit,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);

  // Load real active departments from backend
  useEffect(() => {
    const controller = new AbortController();

    async function loadDepartments() {
      try {
        const result = await fetchPublicDepartmentsRequest(controller.signal);
        if (controller.signal.aborted) {
          return;
        }
        if (!result.ok) {
          setDepartmentsError(result.message);
          return;
        }
        setDepartments(result.data.departments);
        setDepartmentsError(null);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setDepartmentsError("Could not load departments.");
      } finally {
        if (!controller.signal.aborted) {
          setDepartmentsLoading(false);
        }
      }
    }

    void loadDepartments();
    return () => controller.abort();
  }, [departmentsRetryCount]);

  // Load specialists from GET /api/doctors whenever URL-derived params change
  useEffect(() => {
    const controller = new AbortController();

    async function loadDoctors() {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const result = await fetchDoctorsRequest(activeParams, controller.signal);
        if (!result.ok) {
          setDoctors([]);
          setPagination({
            page: activeParams.page,
            limit: activeParams.limit,
            total: 0,
            totalPages: 0,
            hasNextPage: false,
            hasPrevPage: false,
          });
          setErrorMessage(result.message);
          return;
        }

        setDoctors(result.data.doctors);
        setPagination(result.data.pagination);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setDoctors([]);
        setErrorMessage(
          "Could not reach the CareSync server. Please check that the backend is running and try again.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadDoctors();
    return () => controller.abort();
  }, [activeParams, retryCount]);

  const updateUrlParams = useCallback(
    (overrides: Partial<DoctorDirectoryParams>) => {
      const nextParams: DoctorDirectoryParams = {
        ...activeParams,
        ...overrides,
      };
      const nextQuery = buildDoctorDirectoryQueryString(nextParams);
      const nextUrl = nextQuery
        ? `${routes.specialistSearch}?${nextQuery}`
        : routes.specialistSearch;
      const currentUrl = serializedParams
        ? `${routes.specialistSearch}?${serializedParams}`
        : routes.specialistSearch;
      if (nextUrl !== currentUrl) {
        router.push(nextUrl, { scroll: false });
      }
    },
    [activeParams, router, serializedParams],
  );

  function handleSearchSubmit(values: {
    search: string | undefined;
    location: string | undefined;
  }) {
    updateUrlParams({
      search: values.search,
      location: values.location,
      page: 1,
    });
  }

  function handleDepartmentChange(nextDepartment: string) {
    updateUrlParams({
      department: nextDepartment || undefined,
      page: 1,
    });
  }

  function handleRetryDepartments() {
    setDepartmentsLoading(true);
    setDepartmentsError(null);
    setDepartmentsRetryCount((count) => count + 1);
  }

  function handleApplyAdvancedFilters(filters: {
    condition: string | undefined;
    minFee: string | undefined;
    maxFee: string | undefined;
  }) {
    updateUrlParams({
      condition: filters.condition,
      minFee: filters.minFee,
      maxFee: filters.maxFee,
      page: 1,
    });
    setFiltersOpen(false);
  }

  function handleSortChange(nextSort: DoctorSortValue) {
    updateUrlParams({ sort: nextSort, page: 1 });
  }

  function handlePageChange(nextPage: number) {
    updateUrlParams({ page: nextPage });
  }

  function clearFilters() {
    setFiltersOpen(false);
    const currentUrl = serializedParams
      ? `${routes.specialistSearch}?${serializedParams}`
      : routes.specialistSearch;
    if (currentUrl !== routes.specialistSearch) {
      router.push(routes.specialistSearch, { scroll: false });
    }
  }

  function toggleSaved(id: string) {
    setSavedIds((current) =>
      current.includes(id) ? current.filter((savedId) => savedId !== id) : [...current, id],
    );
  }

  const orderedDepartments = useMemo(
    () => sortDepartmentsForDisplay(departments),
    [departments],
  );

  const selectedDepartmentValue = useMemo(
    () =>
      resolveSelectedDepartmentSlug(
        activeParams.department ?? "",
        orderedDepartments,
      ),
    [activeParams.department, orderedDepartments],
  );

  const activeFilterCount =
    Number(Boolean(activeParams.department)) +
    Number(Boolean(activeParams.location)) +
    Number(Boolean(activeParams.condition)) +
    Number(Boolean(activeParams.minFee)) +
    Number(Boolean(activeParams.maxFee));

  const hasAnyActiveFilter = Boolean(activeParams.search) || activeFilterCount > 0;
  const pageStart = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const pageEnd = Math.min(pageStart + doctors.length - 1, pagination.total);

  const searchControlsKey = `${activeParams.search ?? ""}\0${activeParams.location ?? ""}`;
  const filtersPanelKey = `${activeParams.condition ?? ""}\0${activeParams.minFee ?? ""}\0${activeParams.maxFee ?? ""}`;

  const visiblePageNumbers = useMemo(() => {
    const total = pagination.totalPages;
    if (total <= 7) {
      return Array.from({ length: total }, (_, index) => index + 1);
    }

    const start = Math.max(1, pagination.page - 2);
    const end = Math.min(total, start + 4);
    const adjustedStart = Math.max(1, end - 4);
    return Array.from(
      { length: end - adjustedStart + 1 },
      (_, index) => adjustedStart + index,
    );
  }, [pagination.page, pagination.totalPages]);

  const filtersProps = {
    department: selectedDepartmentValue,
    departments: orderedDepartments,
    departmentsLoading,
    departmentsError,
    initialCondition: activeParams.condition ?? "",
    initialMinFee: activeParams.minFee ?? "",
    initialMaxFee: activeParams.maxFee ?? "",
    sortBy: activeParams.sort,
    onDepartmentChange: handleDepartmentChange,
    onRetryDepartments: handleRetryDepartments,
    onApplyAdvancedFilters: handleApplyAdvancedFilters,
    onSortChange: handleSortChange,
    onClear: clearFilters,
  };

  return (
    <main className="min-h-screen bg-white pb-12 text-navy">
      <DirectoryNavbar />

      <section className="border-b border-[#edf0f6] bg-[linear-gradient(180deg,#f5f7fb_0%,#f8faff_100%)] px-4 py-5 text-center sm:py-6">
        <h1 className="text-[24px] font-extrabold leading-tight tracking-[-0.035em] text-[#112957] sm:text-[28px]">
          Find Specialists
        </h1>
        <p className="mt-1 text-[12px] font-medium text-[#596579] sm:text-[13px]">
          Explore verified CareSync doctors by specialty, department, location, and fee
        </p>
      </section>

      <div className="mx-auto mt-4 max-w-[920px] px-4 sm:px-5">
        <SearchControls
          key={searchControlsKey}
          initialQuery={activeParams.search ?? ""}
          initialLocation={activeParams.location ?? ""}
          department={selectedDepartmentValue}
          departments={orderedDepartments}
          onDepartmentChange={handleDepartmentChange}
          onClearQuery={() => updateUrlParams({ search: undefined, page: 1 })}
          onClearLocation={() => updateUrlParams({ location: undefined, page: 1 })}
          onSubmit={handleSearchSubmit}
        />

        <DepartmentFilterBar
          departments={orderedDepartments}
          selectedDepartment={selectedDepartmentValue}
          isLoading={departmentsLoading}
          errorMessage={departmentsError}
          onSelectDepartment={handleDepartmentChange}
          onRetry={handleRetryDepartments}
        />

        <div className="mt-5 lg:grid lg:grid-cols-[216px_minmax(0,1fr)] lg:items-start lg:gap-4">
          <div className="mb-3 lg:hidden">
            <button
              type="button"
              aria-expanded={filtersOpen}
              aria-controls="mobile-specialist-filters"
              onClick={() => setFiltersOpen((current) => !current)}
              className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-[#e3e9f3] bg-[#f8faff] px-3 text-[12px] font-bold text-navy transition-colors hover:bg-[#f0f5ff] focus-visible:outline"
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </button>
            {filtersOpen && (
              <div id="mobile-specialist-filters" className="mt-2">
                <FiltersPanel key={`mobile-${filtersPanelKey}`} idPrefix="mobile" {...filtersProps} />
              </div>
            )}
          </div>

          <aside className="hidden lg:block">
            <FiltersPanel key={`desktop-${filtersPanelKey}`} idPrefix="desktop" {...filtersProps} />
          </aside>

          <section aria-label="Specialist results" className="min-w-0">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-[#596579]">
              <p aria-live="polite">
                {isLoading
                  ? "Loading specialists…"
                  : errorMessage
                    ? "Unable to load specialists"
                    : `Showing ${pageStart}–${pageEnd} of ${pagination.total} verified ${pagination.total === 1 ? "specialist" : "specialists"}`}
              </p>
              {hasAnyActiveFilter && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="cursor-pointer font-bold text-primary hover:text-blue-800 focus-visible:outline"
                >
                  Clear all
                </button>
              )}
            </div>

            {isLoading ? (
              <div
                aria-busy="true"
                aria-label="Loading specialist cards"
                className="grid grid-cols-1 gap-3 sm:grid-cols-2"
              >
                {Array.from({ length: Math.min(activeParams.limit, DEFAULT_DIRECTORY_LIMIT) }, (_, index) => (
                  <SpecialistCardSkeleton key={index} />
                ))}
              </div>
            ) : errorMessage ? (
              <div
                role="alert"
                className="rounded-xl border border-[#f1b8c2] bg-[#fff5f6] px-5 py-9 text-center"
              >
                <AlertCircle size={26} className="mx-auto text-[#c93855]" aria-hidden="true" />
                <h2 className="mt-3 text-[15px] font-extrabold text-[#98263d]">
                  Could not load specialists
                </h2>
                <p className="mx-auto mt-1 max-w-[380px] text-[12px] leading-relaxed text-[#7c2538]">
                  {errorMessage}
                </p>
                <button
                  type="button"
                  onClick={() => setRetryCount((count) => count + 1)}
                  className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-[13px] font-bold text-white transition-colors hover:bg-blue-800 focus-visible:outline"
                >
                  <RefreshCw size={14} aria-hidden="true" />
                  Retry
                </button>
              </div>
            ) : doctors.length > 0 ? (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {doctors.map((doctor) => (
                  <li key={doctor.id} className="min-w-0">
                    <SpecialistCard
                      doctor={doctor}
                      saved={savedIds.includes(doctor.id)}
                      onToggleSaved={toggleSaved}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="rounded-xl border border-dashed border-[#cfd9ea] bg-[#f8faff] px-5 py-10 text-center">
                <Search size={24} className="mx-auto text-[#7890bb]" aria-hidden="true" />
                <h2 className="mt-3 text-[15px] font-extrabold text-navy">No specialists found</h2>
                <p className="mx-auto mt-1 max-w-[360px] text-[12px] leading-relaxed text-slate-ink/85">
                  No verified specialists matched your current search or filter criteria. Try adjusting your filters or clearing them.
                </p>
                {hasAnyActiveFilter && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-4 cursor-pointer rounded-lg bg-primary px-4 py-2 text-[13px] font-bold text-white transition-colors hover:bg-blue-800 focus-visible:outline"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}

            {!isLoading && !errorMessage && pagination.totalPages > 1 && (
              <nav aria-label="Specialist result pages" className="mt-5 flex items-center justify-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => handlePageChange(Math.max(1, pagination.page - 1))}
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-[#e0e7f1] bg-white text-[#64748b] transition-colors hover:bg-[#f2f6fc] focus-visible:outline disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                </button>
                {visiblePageNumbers.map((pageNumber) => (
                  <button
                    key={pageNumber}
                    type="button"
                    aria-current={pagination.page === pageNumber ? "page" : undefined}
                    aria-label={`Page ${pageNumber}`}
                    onClick={() => handlePageChange(pageNumber)}
                    className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-full border text-[11px] font-semibold transition-colors focus-visible:outline ${
                      pagination.page === pageNumber
                        ? "border-primary bg-primary text-white shadow-sm"
                        : "border-[#e0e7f1] bg-white text-[#334155] hover:bg-[#f2f6fc]"
                    }`}
                  >
                    {pageNumber}
                  </button>
                ))}
                <button
                  type="button"
                  aria-label="Next page"
                  disabled={!pagination.hasNextPage}
                  onClick={() => handlePageChange(Math.min(pagination.totalPages, pagination.page + 1))}
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-[#e0e7f1] bg-white text-[#64748b] transition-colors hover:bg-[#f2f6fc] focus-visible:outline disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </nav>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
