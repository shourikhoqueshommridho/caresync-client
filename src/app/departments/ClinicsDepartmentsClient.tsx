"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  ChevronRight,
  CircleAlert,
  Clock,
  HelpCircle,
  LifeBuoy,
  MapPin,
  Phone,
  Search,
  X,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { departmentRoute, routes } from "@/lib/routes";
import {
  DEFAULT_CLINIC_IMAGE,
  demoClinics,
  directoryDepartments,
  helpQuickLinks,
  type ClinicItem,
  type DepartmentDirectoryItem,
} from "./departments-data";

const departmentBySlug = new Map<string, DepartmentDirectoryItem>(
  directoryDepartments.map((department) => [department.slug, department]),
);

function ClinicImage({
  src,
  alt,
  sizes,
}: {
  src: string;
  alt: string;
  sizes: string;
}) {
  const [hasError, setHasError] = useState(false);
  const resolvedSrc = hasError ? DEFAULT_CLINIC_IMAGE : src;

  return (
    <Image
      src={resolvedSrc}
      alt={alt}
      fill
      sizes={sizes}
      className="object-cover"
      onError={() => {
        if (!hasError) {
          setHasError(true);
        }
      }}
    />
  );
}

export default function ClinicsDepartmentsClient() {
  const [searchInput, setSearchInput] = useState("");
  const [selectedDepartmentSlug, setSelectedDepartmentSlug] = useState<string | null>(null);
  const [activeDepartmentModal, setActiveDepartmentModal] = useState<DepartmentDirectoryItem | null>(null);
  const [activeClinicModal, setActiveClinicModal] = useState<ClinicItem | null>(null);
  const [emergencyModalOpen, setEmergencyModalOpen] = useState(false);

  const normalizedQuery = searchInput.trim().toLowerCase();

  const filteredDepartments = useMemo(() => {
    if (!normalizedQuery) return directoryDepartments;
    return directoryDepartments.filter((department) => {
      const haystack = [
        department.name,
        department.description,
        ...department.highlights,
        ...department.keywords,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [normalizedQuery]);

  const filteredClinics = useMemo(() => {
    return demoClinics.filter((clinic) => {
      if (selectedDepartmentSlug && !clinic.departments.includes(selectedDepartmentSlug)) {
        return false;
      }
      if (!normalizedQuery) return true;
      const departmentNames = clinic.departments
        .map((slug) => departmentBySlug.get(slug)?.name ?? slug)
        .join(" ");
      const haystack = [
        clinic.name,
        clinic.badge,
        clinic.shortDescription,
        clinic.location,
        clinic.hours,
        departmentNames,
        ...clinic.services,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [normalizedQuery, selectedDepartmentSlug]);

  const hasOpenModal = Boolean(activeDepartmentModal || activeClinicModal || emergencyModalOpen);

  useEffect(() => {
    if (!hasOpenModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveDepartmentModal(null);
        setActiveClinicModal(null);
        setEmergencyModalOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [hasOpenModal]);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const targetId = filteredDepartments.length > 0 ? "our-departments" : "our-clinics";
    document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setSelectedDepartmentSlug(null);
  };

  const selectedDepartmentName = selectedDepartmentSlug
    ? departmentBySlug.get(selectedDepartmentSlug)?.name ?? null
    : null;

  const relatedClinicsForModal = useMemo(() => {
    if (!activeDepartmentModal) return [];
    return demoClinics.filter((clinic) => clinic.departments.includes(activeDepartmentModal.slug));
  }, [activeDepartmentModal]);

  return (
    <div className="min-h-screen overflow-x-clip bg-[#f7fafe] text-navy">
      <div className="hero-gradient border-b border-[#e2ebf9]">
        <Navbar activeHref={routes.departments} />

        <section
          aria-labelledby="clinics-departments-heading"
          className="mx-auto max-w-[1640px] px-5 pb-12 pt-8 sm:px-8 lg:px-12 lg:pb-16 lg:pt-12"
        >
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-14">
            <div className="min-w-0">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#d6e4fb] bg-white/85 px-3.5 py-1.5 text-[12px] font-bold text-primary shadow-sm">
                <Building2 size={14} aria-hidden="true" />
                CareSync Directory
                <span className="h-1 w-1 rounded-full bg-primary/50" aria-hidden="true" />
                <span className="text-slate-ink">Illustrative demo listings</span>
              </div>

              <h1
                id="clinics-departments-heading"
                className="text-balance text-[36px] font-extrabold leading-[1.08] tracking-tight text-navy sm:text-[46px] lg:text-[52px]"
              >
                Clinics &amp; <span className="text-primary">Departments</span>
              </h1>

              <p className="mt-4 max-w-[600px] text-[15px] leading-relaxed text-slate-ink sm:text-[16px]">
                Explore specialized medical departments and outpatient clinics across CareSync. Search by
                department, symptom keyword, or clinic location to plan your next consultation.
              </p>

              <form
                onSubmit={handleSearchSubmit}
                role="search"
                aria-label="Search departments and clinics"
                className="mt-7 flex flex-col gap-2.5 rounded-2xl border border-[#dce6f7] bg-white p-2 shadow-[0_14px_34px_-22px_rgba(9,30,92,0.35)] sm:flex-row sm:items-center"
              >
                <label htmlFor="directory-search" className="sr-only">
                  Search departments or clinics
                </label>
                <div className="relative flex min-w-0 flex-1 items-center">
                  <Search
                    size={18}
                    className="pointer-events-none absolute left-3.5 text-slate-ink/60"
                    aria-hidden="true"
                  />
                  <input
                    id="directory-search"
                    type="search"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder="Search departments, services, or clinic locations..."
                    className="h-11 w-full rounded-xl bg-transparent pl-10 pr-9 text-[14px] font-medium text-navy placeholder:text-slate-ink/55 focus:outline-none"
                  />
                  {searchInput && (
                    <button
                      type="button"
                      onClick={() => setSearchInput("")}
                      aria-label="Clear search query"
                      className="absolute right-2 flex size-7 cursor-pointer items-center justify-center rounded-full text-slate-ink/60 transition-colors hover:bg-[#eef3fc] hover:text-navy"
                    >
                      <X size={15} aria-hidden="true" />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-6 text-[13.5px] font-bold text-white shadow-[0_8px_18px_-10px_rgba(10,92,245,0.9)] transition-colors hover:bg-blue-800"
                >
                  <Search size={15} aria-hidden="true" />
                  Search
                </button>
              </form>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] font-semibold text-slate-ink">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
                  10 Medical Departments
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-emerald-500" aria-hidden="true" />
                  {demoClinics.length} Sample Clinics
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-amber-500" aria-hidden="true" />
                  Demo preview data
                </span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[540px] lg:max-w-none">
              <div className="card-surface overflow-hidden rounded-[28px] p-2.5 sm:p-3">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[20px] bg-[#e8f1fe]">
                  <Image
                    src="/images/hospital.png"
                    alt="Modern CareSync healthcare clinic building"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy/55 via-navy/10 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="rounded-xl bg-white/92 px-3.5 py-2 shadow-sm backdrop-blur">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-primary">
                        Outpatient Network
                      </p>
                      <p className="text-[13.5px] font-extrabold text-navy">
                        Coordinated Specialty Care
                      </p>
                    </div>
                    <Link
                      href={routes.specialistSearch}
                      className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[12px] font-bold text-white shadow-sm transition-colors hover:bg-blue-800"
                    >
                      Find Specialists
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <main className="mx-auto max-w-[1640px] px-5 py-10 sm:px-8 lg:px-12 lg:py-14">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_310px] xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-12">
            {/* Our Departments */}
            <section id="our-departments" aria-labelledby="our-departments-heading" className="scroll-mt-6">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2
                    id="our-departments-heading"
                    className="text-[24px] font-extrabold tracking-tight text-navy sm:text-[28px]"
                  >
                    Our Departments
                  </h2>
                  <p className="mt-1 text-[14px] text-slate-ink">
                    Select any department to view care areas and matching clinic profiles.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-[#dce6f7] bg-white px-3 py-1 text-[12px] font-bold text-slate-ink">
                    {filteredDepartments.length} of {directoryDepartments.length} shown
                  </span>
                  {(normalizedQuery || selectedDepartmentSlug) && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="cursor-pointer rounded-full border border-[#d0e0fc] bg-[#eef4ff] px-3 py-1 text-[12px] font-bold text-primary transition-colors hover:bg-[#dce8fe]"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              {filteredDepartments.length === 0 ? (
                <div className="card-surface rounded-2xl p-8 text-center">
                  <p className="text-[15px] font-bold text-navy">
                    No departments match &ldquo;{searchInput.trim()}&rdquo;.
                  </p>
                  <p className="mt-1 text-[13.5px] text-slate-ink">
                    Try searching for heart, skin, imaging, child care, or clear the search filter.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-4 cursor-pointer rounded-full bg-primary px-5 py-2 text-[12.5px] font-bold text-white transition-colors hover:bg-blue-800"
                  >
                    Reset search
                  </button>
                </div>
              ) : (
                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
                  {filteredDepartments.map((department) => {
                    const Icon = department.icon;
                    const isSelected = selectedDepartmentSlug === department.slug;
                    return (
                      <li key={department.slug} className="min-w-0">
                        <button
                          type="button"
                          onClick={() => setActiveDepartmentModal(department)}
                          aria-label={`View details for ${department.name}`}
                          className={`card-surface group flex h-full w-full cursor-pointer flex-col items-start rounded-2xl p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_14px_30px_-18px_rgba(10,92,245,0.45)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                            isSelected ? "border-primary ring-2 ring-primary/20" : ""
                          }`}
                        >
                          <div
                            className="mb-3.5 flex size-12 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105"
                            style={{ backgroundColor: department.background }}
                          >
                            <Icon
                              size={24}
                              strokeWidth={1.9}
                              style={{ color: department.color }}
                              aria-hidden="true"
                            />
                          </div>
                          <h3 className="text-[15px] font-extrabold leading-snug text-navy">
                            {department.name}
                          </h3>
                          <p className="mt-1.5 flex-1 text-[12.5px] leading-relaxed text-slate-ink/90">
                            {department.description}
                          </p>
                          <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-bold text-primary">
                            View department
                            <ChevronRight
                              size={14}
                              className="transition-transform group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Our Clinics */}
            <section id="our-clinics" aria-labelledby="our-clinics-heading" className="scroll-mt-6">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2
                    id="our-clinics-heading"
                    className="text-[24px] font-extrabold tracking-tight text-navy sm:text-[28px]"
                  >
                    Our Clinics
                  </h2>
                  <p className="mt-1 text-[14px] text-slate-ink">
                    Illustrative sample clinic listings showing location, hours, and available departments.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {selectedDepartmentName && (
                    <button
                      type="button"
                      onClick={() => setSelectedDepartmentSlug(null)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#dce8fe] px-3 py-1 text-[12px] font-bold text-primary transition-colors hover:bg-[#cbdefe]"
                    >
                      Filtered: {selectedDepartmentName}
                      <X size={13} aria-hidden="true" />
                    </button>
                  )}
                  <span className="rounded-full border border-[#dce6f7] bg-white px-3 py-1 text-[12px] font-bold text-slate-ink">
                    {filteredClinics.length} {filteredClinics.length === 1 ? "clinic" : "clinics"}
                  </span>
                </div>
              </div>

              {filteredClinics.length === 0 ? (
                <div className="card-surface rounded-2xl p-8 text-center">
                  <p className="text-[15px] font-bold text-navy">
                    No sample clinics match your current search or department filter.
                  </p>
                  <p className="mt-1 text-[13.5px] text-slate-ink">
                    Reset filters to browse all illustrative CareSync clinic listings.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-4 cursor-pointer rounded-full bg-primary px-5 py-2 text-[12.5px] font-bold text-white transition-colors hover:bg-blue-800"
                  >
                    Show all clinics
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {filteredClinics.map((clinic) => (
                    <article
                      key={clinic.id}
                      className="card-surface flex h-full min-w-0 flex-col overflow-hidden rounded-2xl transition-shadow duration-200 hover:shadow-[0_18px_38px_-22px_rgba(9,30,92,0.38)]"
                    >
                      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#e8f1fe]">
                        <ClinicImage
                          key={clinic.image}
                          src={clinic.image}
                          alt={`${clinic.name} healthcare facility`}
                          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 45vw, 35vw"
                        />
                        <span className="absolute left-3.5 top-3.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-primary shadow-sm">
                          {clinic.badge}
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col p-5">
                        <h3 className="text-[18px] font-extrabold leading-snug text-navy">
                          {clinic.name}
                        </h3>
                        <p className="mt-2 text-[13.5px] leading-relaxed text-slate-ink">
                          {clinic.shortDescription}
                        </p>

                        <dl className="mt-4 space-y-2 text-[12.5px] font-medium text-slate-ink">
                          <div className="flex items-start gap-2">
                            <MapPin size={15} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                            <dt className="sr-only">Location</dt>
                            <dd>{clinic.location}</dd>
                          </div>
                          <div className="flex items-start gap-2">
                            <Clock size={15} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                            <dt className="sr-only">Opening hours</dt>
                            <dd>{clinic.hours}</dd>
                          </div>
                        </dl>

                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {clinic.departments.map((slug) => {
                            const dept = departmentBySlug.get(slug);
                            if (!dept) return null;
                            return (
                              <span
                                key={slug}
                                className="rounded-full bg-[#f0f5fe] px-2.5 py-1 text-[11px] font-bold text-slate-ink"
                              >
                                {dept.name}
                              </span>
                            );
                          })}
                        </div>

                        <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#ebf0fa] pt-4">
                          <button
                            type="button"
                            onClick={() => setActiveClinicModal(clinic)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[12.5px] font-bold text-white shadow-sm transition-colors hover:bg-blue-800"
                          >
                            View Details
                            <ArrowRight size={14} aria-hidden="true" />
                          </button>
                          <Link
                            href={routes.specialistSearch}
                            className="text-[12.5px] font-bold text-primary transition-colors hover:text-blue-800"
                          >
                            Find Specialists
                          </Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Need Help Sidebar */}
          <aside aria-label="Need help sidebar" className="min-w-0 space-y-5 lg:sticky lg:top-6 lg:self-start">
            <div className="card-surface rounded-2xl p-5">
              <div className="flex items-center gap-2.5">
                <div className="flex size-10 items-center justify-center rounded-xl bg-[#e8f1fe] text-primary">
                  <HelpCircle size={20} aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-[17px] font-extrabold leading-tight text-navy">Need Help?</h2>
                  <p className="text-[12px] font-semibold text-slate-ink">Patient support guidance</p>
                </div>
              </div>

              <p className="mt-3.5 text-[13px] leading-relaxed text-slate-ink">
                Not sure which department fits your needs? Use our specialist directory or reach out
                through our support page for general platform assistance.
              </p>

              <button
                type="button"
                onClick={() => setEmergencyModalOpen(true)}
                className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-[13px] font-bold text-white shadow-[0_8px_18px_-10px_rgba(225,29,72,0.85)] transition-colors hover:bg-rose-700"
              >
                <Phone size={15} aria-hidden="true" />
                Emergency Contact
              </button>

              <div className="mt-4 rounded-xl border border-[#e5edf9] bg-[#f6f9ff] p-3 text-[12px] text-slate-ink">
                <div className="flex items-start gap-2">
                  <CalendarDays size={15} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                  <p>
                    <span className="font-bold text-navy">Demo notice:</span> Clinic addresses, hours,
                    and phone notices on this page are illustrative sample content.
                  </p>
                </div>
              </div>
            </div>

            <div className="card-surface rounded-2xl p-5">
              <div className="mb-3 flex items-center gap-2">
                <LifeBuoy size={17} className="text-primary" aria-hidden="true" />
                <h3 className="text-[15px] font-extrabold text-navy">Quick Links</h3>
              </div>

              <ul className="space-y-1.5">
                {helpQuickLinks.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="group flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 transition-colors hover:bg-[#f1f6fe]"
                    >
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-navy group-hover:text-primary">
                          {item.label}
                        </p>
                        <p className="truncate text-[11.5px] text-slate-ink/85">{item.description}</p>
                      </div>
                      <ChevronRight
                        size={15}
                        className="shrink-0 text-slate-ink/50 transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </main>

      <Footer />

      {/* Department Details Modal */}
      {activeDepartmentModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="department-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4 backdrop-blur-[2px]"
          onClick={() => setActiveDepartmentModal(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-[560px] overflow-y-auto rounded-2xl border border-[#dce6f7] bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div
                  className="flex size-12 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: activeDepartmentModal.background }}
                >
                  <activeDepartmentModal.icon
                    size={24}
                    style={{ color: activeDepartmentModal.color }}
                    aria-hidden="true"
                  />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-primary">
                    Department Overview
                  </p>
                  <h3 id="department-modal-title" className="text-[22px] font-extrabold text-navy">
                    {activeDepartmentModal.name}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveDepartmentModal(null)}
                aria-label="Close department details"
                className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#f1f5fc] text-navy transition-colors hover:bg-[#e2ebfa]"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <p className="mt-4 text-[14px] leading-relaxed text-slate-ink">
              {activeDepartmentModal.description}
            </p>

            <div className="mt-5">
              <h4 className="text-[13px] font-extrabold uppercase tracking-wide text-navy">
                Common Focus Areas
              </h4>
              <ul className="mt-2.5 space-y-2">
                {activeDepartmentModal.highlights.map((highlight) => (
                  <li key={highlight} className="flex items-center gap-2 text-[13.5px] text-slate-ink">
                    <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                    {highlight}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5">
              <h4 className="text-[13px] font-extrabold uppercase tracking-wide text-navy">
                Sample Clinics Offering {activeDepartmentModal.name}
              </h4>
              <div className="mt-2.5 space-y-2">
                {relatedClinicsForModal.map((clinic) => (
                  <div
                    key={clinic.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#e5edf9] bg-[#f8fbff] p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-bold text-navy">{clinic.name}</p>
                      <p className="truncate text-[11.5px] text-slate-ink">{clinic.location}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveDepartmentModal(null);
                        setActiveClinicModal(clinic);
                      }}
                      className="shrink-0 cursor-pointer rounded-full border border-[#d0e0fc] bg-white px-3 py-1 text-[11.5px] font-bold text-primary transition-colors hover:bg-[#eef4ff]"
                    >
                      Details
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-[#ebf0fa] pt-4">
              <button
                type="button"
                onClick={() => {
                  setSelectedDepartmentSlug(activeDepartmentModal.slug);
                  setActiveDepartmentModal(null);
                  document.getElementById("our-clinics")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="cursor-pointer rounded-full border border-[#d0e0fc] bg-[#eef4ff] px-4 py-2 text-[12.5px] font-bold text-primary transition-colors hover:bg-[#dce8fe]"
              >
                Filter Clinics
              </button>
              <Link
                href={routes.specialistSearch}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[12.5px] font-bold text-white transition-colors hover:bg-blue-800"
              >
                Find Specialists
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
              {activeDepartmentModal.hasStaticPage && (
                <Link
                  href={departmentRoute(activeDepartmentModal.slug)}
                  className="inline-flex items-center gap-1 text-[12.5px] font-bold text-slate-ink transition-colors hover:text-primary"
                >
                  Department page
                  <ChevronRight size={14} aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Clinic Details Modal */}
      {activeClinicModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clinic-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4 backdrop-blur-[2px]"
          onClick={() => setActiveClinicModal(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-[600px] overflow-y-auto rounded-2xl border border-[#dce6f7] bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="relative aspect-[16/8] w-full overflow-hidden bg-[#e8f1fe]">
              <ClinicImage
                key={activeClinicModal.image}
                src={activeClinicModal.image}
                alt={`${activeClinicModal.name} healthcare facility`}
                sizes="(max-width: 640px) 100vw, 600px"
              />
              <button
                type="button"
                onClick={() => setActiveClinicModal(null)}
                aria-label="Close clinic details"
                className="absolute right-3.5 top-3.5 flex size-9 cursor-pointer items-center justify-center rounded-full bg-white/95 text-navy shadow-sm transition-colors hover:bg-white"
              >
                <X size={18} aria-hidden="true" />
              </button>
              <span className="absolute bottom-3.5 left-3.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-primary shadow-sm">
                {activeClinicModal.badge}
              </span>
            </div>

            <div className="p-6">
              <h3 id="clinic-modal-title" className="text-[22px] font-extrabold text-navy">
                {activeClinicModal.name}
              </h3>
              <p className="mt-2 text-[14px] leading-relaxed text-slate-ink">
                {activeClinicModal.fullDescription}
              </p>

              <dl className="mt-4 space-y-2.5 rounded-xl border border-[#e5edf9] bg-[#f8fbff] p-4 text-[13px] text-slate-ink">
                <div className="flex items-start gap-2.5">
                  <MapPin size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                  <div>
                    <dt className="font-bold text-navy">Location</dt>
                    <dd>{activeClinicModal.location}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                  <div>
                    <dt className="font-bold text-navy">Opening Hours</dt>
                    <dd>{activeClinicModal.hours}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Phone size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                  <div>
                    <dt className="font-bold text-navy">Contact</dt>
                    <dd>{activeClinicModal.phoneNotice}</dd>
                  </div>
                </div>
              </dl>

              <div className="mt-5">
                <h4 className="text-[13px] font-extrabold uppercase tracking-wide text-navy">
                  Available Departments
                </h4>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeClinicModal.departments.map((slug) => {
                    const dept = departmentBySlug.get(slug);
                    if (!dept) return null;
                    return (
                      <span
                        key={slug}
                        className="rounded-full bg-[#eef4ff] px-3 py-1 text-[12px] font-bold text-primary"
                      >
                        {dept.name}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5">
                <h4 className="text-[13px] font-extrabold uppercase tracking-wide text-navy">
                  Sample Services
                </h4>
                <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {activeClinicModal.services.map((service) => (
                    <li key={service} className="flex items-center gap-2 text-[13px] text-slate-ink">
                      <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                      {service}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-[#ebf0fa] pt-4">
                <button
                  type="button"
                  onClick={() => setActiveClinicModal(null)}
                  className="cursor-pointer rounded-full border border-[#d9e4f7] px-4 py-2 text-[12.5px] font-bold text-navy transition-colors hover:bg-[#f4f7ff]"
                >
                  Close
                </button>
                <Link
                  href={routes.specialistSearch}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 text-[12.5px] font-bold text-white transition-colors hover:bg-blue-800"
                >
                  Find Specialists
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Emergency Contact Modal */}
      {emergencyModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="emergency-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4 backdrop-blur-[2px]"
          onClick={() => setEmergencyModalOpen(false)}
        >
          <div
            className="w-full max-w-[460px] rounded-2xl border border-rose-200 bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <CircleAlert size={22} aria-hidden="true" />
                </div>
                <div>
                  <h3 id="emergency-modal-title" className="text-[19px] font-extrabold text-navy">
                    Emergency Contact
                  </h3>
                  <p className="text-[12px] font-semibold text-rose-600">Important safety notice</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEmergencyModalOpen(false)}
                aria-label="Close emergency notice"
                className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#f1f5fc] text-navy transition-colors hover:bg-[#e2ebfa]"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <p className="mt-4 text-[13.5px] leading-relaxed text-slate-ink">
              CareSync&apos;s clinics directory is currently a <strong className="text-navy">demo preview</strong>{" "}
              and does not provide live emergency dispatch or active clinic hotlines.
            </p>
            <p className="mt-3 text-[13.5px] leading-relaxed text-slate-ink">
              If you are experiencing a medical emergency, please call your local emergency number
              (such as <strong className="text-navy">999</strong> in Bangladesh) or go directly to the
              nearest hospital emergency department.
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <Link
                href={routes.contact}
                className="rounded-full border border-[#d9e4f7] px-4 py-2 text-[12.5px] font-bold text-navy transition-colors hover:bg-[#f4f7ff]"
              >
                Contact Support
              </Link>
              <button
                type="button"
                onClick={() => setEmergencyModalOpen(false)}
                className="cursor-pointer rounded-full bg-primary px-5 py-2 text-[12.5px] font-bold text-white transition-colors hover:bg-blue-800"
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
