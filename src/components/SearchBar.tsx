"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowRight, Search } from "lucide-react";
import { MAX_SEARCH_LENGTH } from "@/lib/doctor-directory";
import { routes } from "@/lib/routes";

type SearchStatus = { kind: "error"; message: string };

export default function SearchBar() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<SearchStatus | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const searchTerm = query.trim();

    if (searchTerm.length === 0) {
      setStatus({
        kind: "error",
        message: "Enter a specialist name, condition, or city to search.",
      });
      return;
    }

    if (searchTerm.length < 2) {
      setStatus({
        kind: "error",
        message: "Enter at least 2 characters to search.",
      });
      return;
    }

    if (searchTerm.length > MAX_SEARCH_LENGTH) {
      setStatus({
        kind: "error",
        message: `Search query cannot exceed ${MAX_SEARCH_LENGTH} characters.`,
      });
      return;
    }

    const params = new URLSearchParams({ search: searchTerm });
    router.push(`${routes.specialistSearch}?${params.toString()}`);
  };

  return (
    <div id="ai-health-assistant">
      <form
        role="search"
        noValidate
        onSubmit={handleSubmit}
        className="flex w-full items-center gap-2 rounded-full bg-white p-1.5 pl-4 shadow-[0_14px_30px_-18px_rgba(9,30,92,0.45)] ring-1 ring-[#e6eefb]"
      >
        <Search size={20} className="shrink-0 text-slate-ink" aria-hidden="true" />
        <label htmlFor="care-search" className="sr-only">
          Search by specialist name, condition, or city
        </label>
        <input
          id="care-search"
          name="q"
          type="search"
          required
          minLength={2}
          maxLength={MAX_SEARCH_LENGTH}
          value={query}
          aria-invalid={status?.kind === "error"}
          aria-describedby="care-search-status"
          onChange={(event) => {
            setQuery(event.target.value);
            if (status) {
              setStatus(null);
            }
          }}
          placeholder="Search by specialist, condition (e.g. Heart Care), or city..."
          className="min-w-0 flex-1 bg-transparent py-2.5 text-[13px] font-medium text-navy outline-none placeholder:text-slate-ink/80 sm:text-sm"
        />
        <button
          type="submit"
          className="flex shrink-0 cursor-pointer items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-[13px] font-bold text-white shadow-[0_8px_18px_-8px_rgba(10,92,245,0.9)] transition-colors hover:bg-blue-800 sm:px-7 sm:text-sm"
        >
          Search
          <ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" />
        </button>
      </form>
      <p
        id="care-search-status"
        role={status?.kind === "error" ? "alert" : "status"}
        aria-live={status?.kind === "error" ? "assertive" : "polite"}
        className={`mt-2 min-h-5 px-2 text-xs font-semibold ${
          status?.kind === "error" ? "text-red-700" : "text-navy"
        }`}
      >
        {status?.message ?? ""}
      </p>
    </div>
  );
}
