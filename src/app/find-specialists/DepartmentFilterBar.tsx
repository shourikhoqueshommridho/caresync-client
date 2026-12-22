"use client";

import {
  Activity,
  AlertCircle,
  Baby,
  Bone,
  Brain,
  Droplet,
  HeartPulse,
  LayoutGrid,
  RefreshCw,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import type { PublicDepartment } from "@/lib/doctor-directory";

const CORE_DEPARTMENT_ORDER = [
  "cardiology",
  "neurology",
  "pediatrics",
  "dermatology",
  "orthopedics",
  "general-medicine",
] as const;

const CORE_ORDER_INDEX = new Map<string, number>(
  CORE_DEPARTMENT_ORDER.map((slug, index) => [slug, index]),
);

const DEPARTMENT_ICONS: Record<string, LucideIcon> = {
  cardiology: HeartPulse,
  neurology: Brain,
  pediatrics: Baby,
  dermatology: Droplet,
  orthopedics: Bone,
  "general-medicine": Stethoscope,
};

export function getDepartmentIcon(slug: string): LucideIcon {
  const normalized = slug.trim().toLowerCase();
  return DEPARTMENT_ICONS[normalized] ?? Activity;
}

export function sortDepartmentsForDisplay(
  departments: PublicDepartment[],
): PublicDepartment[] {
  return [...departments].sort((a, b) => {
    const aIndex = CORE_ORDER_INDEX.get(a.slug.toLowerCase());
    const bIndex = CORE_ORDER_INDEX.get(b.slug.toLowerCase());

    if (aIndex !== undefined && bIndex !== undefined) {
      return aIndex - bIndex;
    }
    if (aIndex !== undefined) return -1;
    if (bIndex !== undefined) return 1;
    return a.name.localeCompare(b.name);
  });
}

export function resolveSelectedDepartmentSlug(
  rawDepartment: string,
  departments: PublicDepartment[],
): string {
  const trimmed = rawDepartment.trim();
  if (!trimmed) return "";

  const matched = departments.find(
    (dept) =>
      dept.slug.toLowerCase() === trimmed.toLowerCase() || dept.id === trimmed,
  );
  return matched ? matched.slug : trimmed;
}

type DepartmentFilterBarProps = {
  departments: PublicDepartment[];
  selectedDepartment: string;
  isLoading: boolean;
  errorMessage: string | null;
  onSelectDepartment: (slug: string) => void;
  onRetry: () => void;
};

export default function DepartmentFilterBar({
  departments,
  selectedDepartment,
  isLoading,
  errorMessage,
  onSelectDepartment,
  onRetry,
}: DepartmentFilterBarProps) {
  const isAllSelected = selectedDepartment === "";

  return (
    <div
      role="group"
      aria-label="Filter specialists by department"
      className="mt-3"
    >
      {errorMessage ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#f1b8c2] bg-[#fff5f6] px-3 py-2 text-[11px] font-medium text-[#98263d]"
        >
          <span className="inline-flex items-center gap-1.5">
            <AlertCircle size={14} className="shrink-0" aria-hidden="true" />
            {errorMessage}
          </span>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#e7a7b3] bg-white px-2.5 py-1 text-[11px] font-bold text-[#98263d] transition-colors hover:bg-[#ffeef0] focus-visible:outline"
          >
            <RefreshCw size={12} aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : (
        <div className="flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <button
            type="button"
            aria-pressed={isAllSelected}
            onClick={() => onSelectDepartment("")}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              isAllSelected
                ? "border-primary bg-primary text-white shadow-sm"
                : "border-[#dbe4f2] bg-[#f8faff] text-[#293447] hover:border-primary/40 hover:bg-[#eef4ff] hover:text-primary"
            }`}
          >
            <LayoutGrid size={14} aria-hidden="true" />
            All Departments
          </button>

          {isLoading ? (
            Array.from({ length: CORE_DEPARTMENT_ORDER.length }, (_, index) => (
              <div
                key={index}
                aria-hidden="true"
                className="h-[34px] w-28 shrink-0 animate-pulse rounded-full border border-[#e6ecf6] bg-[#eef3fb]"
              />
            ))
          ) : departments.length === 0 ? (
            <div
              role="status"
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#e8d5a8] bg-[#fffaf0] px-3 py-1.5 text-[11px] font-medium text-[#7c5a10]"
            >
              <span>No active departments returned by the server.</span>
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex cursor-pointer items-center gap-1 font-bold text-[#7c5a10] underline underline-offset-2 hover:text-[#5c4108] focus-visible:outline"
              >
                <RefreshCw size={11} aria-hidden="true" />
                Retry
              </button>
            </div>
          ) : (
            departments.map((dept) => {
              const Icon = getDepartmentIcon(dept.slug);
              const isSelected =
                selectedDepartment.toLowerCase() === dept.slug.toLowerCase() ||
                selectedDepartment === dept.id;

              return (
                <button
                  key={dept.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectDepartment(dept.slug)}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                    isSelected
                      ? "border-primary bg-primary text-white shadow-sm"
                      : "border-[#dbe4f2] bg-[#f8faff] text-[#293447] hover:border-primary/40 hover:bg-[#eef4ff] hover:text-primary"
                  }`}
                >
                  <Icon size={14} aria-hidden="true" />
                  <span>{dept.name}</span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
