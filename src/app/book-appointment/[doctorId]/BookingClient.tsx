"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  RefreshCw,
  Video,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  calculateConsultationFeeMinorUnits,
  createAppointmentRequest,
  fetchAvailableSlotsRequest,
  formatBdtAmount,
  formatConsultationModeLabel,
  formatConsultationModesLabel,
  formatSlotDateLabel,
  groupSlotsByDate,
  isSlotBookable,
  normalizeSelectedModes,
  type ConsultationMode,
  type SafeAppointment,
  type SafeSlot,
} from "@/lib/booking";
import {
  fetchDoctorByIdRequest,
  formatConsultationFee,
  getDoctorInitials,
  isValidObjectId,
  type PublicDoctor,
} from "@/lib/doctor-directory";
import { resolveDemoDoctorProfile } from "@/lib/demo-doctor-profile";
import { initiateSslcommerzPaymentRequest } from "@/lib/payments";
import { doctorDetailsRoute, routes } from "@/lib/routes";

interface BookingClientProps {
  doctorId: string;
}

type DoctorLoadState =
  | { key: string; status: "success"; doctor: PublicDoctor }
  | { key: string; status: "not-found"; message: string }
  | { key: string; status: "error"; message: string };

type SlotsLoadState =
  | { key: string; status: "success"; slots: SafeSlot[] }
  | { key: string; status: "error"; message: string };

interface FieldErrors {
  slot?: string;
  consultationMode?: string;
  patientName?: string;
  patientEmail?: string;
  patientPhone?: string;
  reason?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function countDigits(value: string): number {
  return value.replace(/\D/g, "").length;
}

function formatExpiryTime(isoDate: string | undefined): string | null {
  if (!isoDate) {
    return null;
  }
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(parsed);
  } catch {
    return isoDate;
  }
}

interface PatientBookingFormProps {
  doctor: PublicDoctor;
  slots: SafeSlot[];
  initialDateParam: string | null;
  initialSlotParam: string | null;
  defaultPatientName: string;
  defaultPatientEmail: string;
  onSlotConflict: () => void;
  onRefreshSlots: () => void;
  onSuccess: (appointment: SafeAppointment) => void;
}

function PatientBookingForm({
  doctor,
  slots,
  initialDateParam,
  initialSlotParam,
  defaultPatientName,
  defaultPatientEmail,
  onSlotConflict,
  onRefreshSlots,
  onSuccess,
}: PatientBookingFormProps) {
  const { fetchWithAuth } = useAuth();
  const groupedDates = groupSlotsByDate(slots);

  // Derive safe initial selection strictly from real, bookable slots.
  const initialMatchingSlot = initialSlotParam
    ? slots.find((slot) => slot.id === initialSlotParam)
    : undefined;

  const initialDate = (() => {
    if (initialMatchingSlot) {
      return initialMatchingSlot.date;
    }
    if (
      initialDateParam &&
      groupedDates.some((group) => group.date === initialDateParam)
    ) {
      return initialDateParam;
    }
    return groupedDates[0]?.date ?? "";
  })();

  const [selectedDate, setSelectedDate] = useState<string>(initialDate);
  const [selectedSlotId, setSelectedSlotId] = useState<string>(
    initialMatchingSlot?.id ?? "",
  );
  const [selectedModes, setSelectedModes] = useState<ConsultationMode[]>(
    initialMatchingSlot?.consultationModes[0]
      ? [initialMatchingSlot.consultationModes[0]]
      : [],
  );

  const [patientName, setPatientName] = useState<string>(defaultPatientName);
  const [patientEmail, setPatientEmail] = useState<string>(defaultPatientEmail);
  const [patientPhone, setPatientPhone] = useState<string>("");
  const [reason, setReason] = useState<string>("");

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const activeGroup =
    groupedDates.find((group) => group.date === selectedDate) ??
    groupedDates[0] ??
    null;

  const selectedSlot = activeGroup
    ? (activeGroup.slots.find((slot) => slot.id === selectedSlotId) ?? null)
    : null;

  const effectiveModes: ConsultationMode[] = selectedSlot
    ? normalizeSelectedModes(
        selectedModes.filter((mode) =>
          selectedSlot.consultationModes.includes(mode),
        ),
      )
    : [];

  function handleDateChange(date: string) {
    setSelectedDate(date);
    setSelectedSlotId("");
    setSelectedModes([]);
    setFieldErrors((prev) => ({ ...prev, slot: undefined }));
    setSubmitError(null);
  }

  function handleSlotSelect(slot: SafeSlot) {
    setSelectedDate(slot.date);
    setSelectedSlotId(slot.id);
    setSelectedModes((current) => {
      const supported = normalizeSelectedModes(
        current.filter((mode) => slot.consultationModes.includes(mode)),
      );
      if (supported.length > 0) {
        return supported;
      }
      return slot.consultationModes[0] ? [slot.consultationModes[0]] : [];
    });
    setFieldErrors((prev) => ({
      ...prev,
      slot: undefined,
      consultationMode: undefined,
    }));
    setSubmitError(null);
  }

  function handleToggleMode(mode: ConsultationMode) {
    if (!selectedSlot || !selectedSlot.consultationModes.includes(mode)) {
      return;
    }
    setSelectedModes((current) => {
      const supported = current.filter((item) =>
        selectedSlot.consultationModes.includes(item),
      );
      const exists = supported.includes(mode);
      const next = exists
        ? supported.filter((item) => item !== mode)
        : [...supported, mode];
      return normalizeSelectedModes(next);
    });
    setFieldErrors((prev) => ({ ...prev, consultationMode: undefined }));
    setSubmitError(null);
  }

  function validate(): FieldErrors {
    const errors: FieldErrors = {};

    if (!selectedSlot) {
      errors.slot = "Please select an available time slot.";
    }
    if (effectiveModes.length === 0) {
      errors.consultationMode =
        "Please select at least one supported consultation mode.";
    } else if (
      selectedSlot &&
      !effectiveModes.every((mode) =>
        selectedSlot.consultationModes.includes(mode),
      )
    ) {
      errors.consultationMode =
        "One or more selected modes are not supported for this slot.";
    }

    const trimmedName = patientName.trim();
    if (trimmedName.length < 2 || trimmedName.length > 100) {
      errors.patientName = "Full name must be between 2 and 100 characters.";
    }

    const trimmedEmail = patientEmail.trim();
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.patientEmail = "Please enter a valid email address.";
    }

    const trimmedPhone = patientPhone.trim();
    if (trimmedPhone.length > 30 || countDigits(trimmedPhone) < 7) {
      errors.patientPhone = "Please enter a valid phone number (at least 7 digits).";
    }

    const trimmedReason = reason.trim();
    if (trimmedReason.length < 10 || trimmedReason.length > 1000) {
      errors.reason =
        "Please describe your reason for visiting (10 to 1,000 characters).";
    }

    return errors;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setSubmitError(null);
    const errors = validate();
    setFieldErrors(errors);

    if (
      Object.keys(errors).length > 0 ||
      !selectedSlot ||
      effectiveModes.length === 0
    ) {
      return;
    }

    if (!isSlotBookable(selectedSlot)) {
      setSubmitError(
        "The selected time slot is no longer in the future. Availability has been refreshed.",
      );
      onSlotConflict();
      return;
    }

    setIsSubmitting(true);

    try {
      const primaryMode = effectiveModes[0]!;
      const result = await createAppointmentRequest(fetchWithAuth, {
        operatorId: doctor.id,
        slotId: selectedSlot.id,
        consultationMode: primaryMode,
        consultationModes: effectiveModes,
        date: selectedSlot.date,
        startTime: selectedSlot.startTime,
        patientName: patientName.trim(),
        patientEmail: patientEmail.trim(),
        patientPhone: patientPhone.trim(),
        reason: reason.trim(),
      });

      if (!result.ok) {
        setSubmitError(result.message);

        const isConflict =
          result.status === 409 ||
          result.code === "SLOT_UNAVAILABLE" ||
          result.code === "SLOT_ALREADY_BOOKED" ||
          result.code === "PAST_SLOT_NOT_ALLOWED";

        if (isConflict) {
          onSlotConflict();
        }
        return;
      }

      onSuccess(result.data.appointment);
    } finally {
      setIsSubmitting(false);
    }
  }

  const calculatedFeeMinorUnits =
    calculateConsultationFeeMinorUnits(effectiveModes);
  const displayedFee =
    calculatedFeeMinorUnits !== null
      ? formatBdtAmount(calculatedFeeMinorUnits)
      : "—";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start"
    >
      {/* Left column: Schedule, mode, and patient details */}
      <div className="space-y-5">
        {/* Step 1: Date & Slot Selection */}
        <section className="rounded-2xl border border-[#e3eaf6] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[17px] font-extrabold text-navy">
                1. Choose Date &amp; Time Slot
              </h2>
              <p className="mt-0.5 text-[12px] text-[#58698b]">
                Showing live available future slots from the specialist&apos;s
                schedule.
              </p>
            </div>
            <button
              type="button"
              onClick={onRefreshSlots}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d6e0f0] bg-white px-3 py-1.5 text-[12px] font-semibold text-navy transition-colors hover:bg-[#f4f7fc]"
            >
              <RefreshCw size={13} aria-hidden="true" />
              Refresh
            </button>
          </div>

          {groupedDates.length === 0 ? (
            <div className="mt-4 rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-5 text-center">
              <CalendarDays
                size={24}
                className="mx-auto text-[#6c7b99]"
                aria-hidden="true"
              />
              <p className="mt-2 text-[14px] font-bold text-navy">
                No Available Slots Right Now
              </p>
              <p className="mt-1 text-[13px] text-[#58698b]">
                This specialist currently has no open upcoming slots. Please
                check back later or choose another specialist.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div>
                <p className="text-[12px] font-bold text-navy">Select date</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {groupedDates.map((group) => {
                    const isActive = activeGroup?.date === group.date;
                    return (
                      <button
                        key={group.date}
                        type="button"
                        onClick={() => handleDateChange(group.date)}
                        aria-pressed={isActive}
                        className={`rounded-xl border px-3.5 py-2 text-[12px] font-bold transition-colors ${
                          isActive
                            ? "border-primary bg-primary text-white shadow-sm"
                            : "border-[#d6e0f0] bg-[#f8faff] text-navy hover:border-primary hover:bg-[#eef4ff]"
                        }`}
                      >
                        {formatSlotDateLabel(group.date)}
                        <span
                          className={`ml-1.5 font-semibold ${
                            isActive ? "text-white/85" : "text-[#58698b]"
                          }`}
                        >
                          ({group.slots.length})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {activeGroup && (
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[12px] font-bold text-navy">
                      Available times
                    </p>
                    {activeGroup.slots[0]?.timezone && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#58698b]">
                        <Clock size={12} aria-hidden="true" />
                        {activeGroup.slots[0].timezone}
                      </span>
                    )}
                  </div>

                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                    {activeGroup.slots.map((slot) => {
                      const isSelected = selectedSlot?.id === slot.id;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => handleSlotSelect(slot)}
                          aria-pressed={isSelected}
                          className={`rounded-xl border px-3 py-2.5 text-center transition-colors ${
                            isSelected
                              ? "border-primary bg-primary text-white shadow-sm"
                              : "border-[#cfe0ff] bg-[#f4f8ff] text-[#174ca7] hover:border-primary hover:bg-[#e8f0ff]"
                          }`}
                        >
                          <span className="block text-[13px] font-bold">
                            {slot.startTime}
                          </span>
                          <span
                            className={`mt-0.5 block text-[10px] font-medium ${
                              isSelected ? "text-white/85" : "text-[#58698b]"
                            }`}
                          >
                            {slot.startTime}–{slot.endTime}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {fieldErrors.slot && (
            <p
              role="alert"
              className="mt-3 text-[12px] font-semibold text-red-600"
            >
              {fieldErrors.slot}
            </p>
          )}
        </section>

        {/* Step 2: Consultation Mode */}
        <section className="rounded-2xl border border-[#e3eaf6] bg-white p-5">
          <h2 className="text-[17px] font-extrabold text-navy">
            2. Consultation Mode
          </h2>
          {!selectedSlot ? (
            <p className="mt-2 text-[13px] text-[#58698b]">
              Select a time slot above to see the consultation modes available
              for that session.
            </p>
          ) : (
            <>
              <p className="mt-1 text-[12px] text-[#58698b]">
                Select one mode or both modes supported by this slot (Video: BDT
                500 · In-Person: BDT 1,000 · Both: BDT 1,500).
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {selectedSlot.consultationModes.map((mode) => {
                  const isSelected = effectiveModes.includes(mode);
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => handleToggleMode(mode)}
                      aria-pressed={isSelected}
                      className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                        isSelected
                          ? "border-primary bg-[#eef4ff] text-navy"
                          : "border-[#dce6f7] bg-white text-slate-ink hover:border-primary/60"
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                          isSelected
                            ? "bg-primary text-white"
                            : "bg-[#f2f6fc] text-primary"
                        }`}
                      >
                        {mode === "video" ? (
                          <Video size={18} aria-hidden="true" />
                        ) : (
                          <Building2 size={18} aria-hidden="true" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-bold">
                          {formatConsultationModeLabel(mode)}
                        </span>
                        <span className="block text-[11px] text-[#58698b]">
                          {mode === "video"
                            ? "Online telehealth · BDT 500"
                            : "In-clinic specialist visit · BDT 1,000"}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {fieldErrors.consultationMode && (
            <p
              role="alert"
              className="mt-3 text-[12px] font-semibold text-red-600"
            >
              {fieldErrors.consultationMode}
            </p>
          )}
        </section>

        {/* Step 3: Patient Details */}
        <section className="rounded-2xl border border-[#e3eaf6] bg-white p-5">
          <h2 className="text-[17px] font-extrabold text-navy">
            3. Patient Information
          </h2>
          <p className="mt-0.5 text-[12px] text-[#58698b]">
            Provide accurate contact details so your appointment reservation can
            be verified.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="booking-patient-name"
                className="mb-1.5 block text-[12px] font-bold text-navy"
              >
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                id="booking-patient-name"
                name="patientName"
                type="text"
                autoComplete="name"
                value={patientName}
                onChange={(event) => {
                  setPatientName(event.target.value);
                  if (fieldErrors.patientName) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      patientName: undefined,
                    }));
                  }
                }}
                maxLength={100}
                placeholder="Your full name"
                className="min-h-[42px] w-full rounded-xl border border-[#d6e0f0] bg-white px-3.5 text-[13px] text-navy outline-none transition-colors focus:border-primary"
              />
              {fieldErrors.patientName && (
                <p
                  role="alert"
                  className="mt-1 text-[11px] font-semibold text-red-600"
                >
                  {fieldErrors.patientName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="booking-patient-email"
                className="mb-1.5 block text-[12px] font-bold text-navy"
              >
                Email Address <span className="text-red-500">*</span>
              </label>
              <input
                id="booking-patient-email"
                name="patientEmail"
                type="email"
                autoComplete="email"
                value={patientEmail}
                onChange={(event) => {
                  setPatientEmail(event.target.value);
                  if (fieldErrors.patientEmail) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      patientEmail: undefined,
                    }));
                  }
                }}
                placeholder="you@example.com"
                className="min-h-[42px] w-full rounded-xl border border-[#d6e0f0] bg-white px-3.5 text-[13px] text-navy outline-none transition-colors focus:border-primary"
              />
              {fieldErrors.patientEmail && (
                <p
                  role="alert"
                  className="mt-1 text-[11px] font-semibold text-red-600"
                >
                  {fieldErrors.patientEmail}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="booking-patient-phone"
                className="mb-1.5 block text-[12px] font-bold text-navy"
              >
                Phone Number <span className="text-red-500">*</span>
              </label>
              <input
                id="booking-patient-phone"
                name="patientPhone"
                type="tel"
                autoComplete="tel"
                value={patientPhone}
                onChange={(event) => {
                  setPatientPhone(event.target.value);
                  if (fieldErrors.patientPhone) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      patientPhone: undefined,
                    }));
                  }
                }}
                maxLength={30}
                placeholder="+880 1XXX-XXXXXX"
                className="min-h-[42px] w-full rounded-xl border border-[#d6e0f0] bg-white px-3.5 text-[13px] text-navy outline-none transition-colors focus:border-primary"
              />
              {fieldErrors.patientPhone && (
                <p
                  role="alert"
                  className="mt-1 text-[11px] font-semibold text-red-600"
                >
                  {fieldErrors.patientPhone}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="booking-reason"
                className="mb-1.5 block text-[12px] font-bold text-navy"
              >
                Reason for Visit <span className="text-red-500">*</span>
              </label>
              <textarea
                id="booking-reason"
                name="reason"
                rows={4}
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value);
                  if (fieldErrors.reason) {
                    setFieldErrors((prev) => ({ ...prev, reason: undefined }));
                  }
                }}
                maxLength={1000}
                placeholder="Briefly describe your symptoms or the reason for this consultation (minimum 10 characters)..."
                className="w-full rounded-xl border border-[#d6e0f0] bg-white px-3.5 py-2.5 text-[13px] text-navy outline-none transition-colors focus:border-primary"
              />
              <div className="mt-1 flex items-center justify-between text-[11px] text-[#6c7b99]">
                <span>
                  {fieldErrors.reason ? (
                    <span role="alert" className="font-semibold text-red-600">
                      {fieldErrors.reason}
                    </span>
                  ) : (
                    "Minimum 10 characters"
                  )}
                </span>
                <span>{reason.length}/1000</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Right sticky summary card */}
      <aside className="rounded-2xl border border-[#dce6f7] bg-white p-5 shadow-[0_10px_30px_-20px_rgba(9,30,92,0.35)] lg:sticky lg:top-5">
        <div className="flex items-center gap-3 border-b border-[#eaf0fa] pb-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#eaf1fc] to-[#d9e7ff] text-[16px] font-extrabold text-[#174ca7]">
            {doctor.profileImage ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={doctor.profileImage}
                alt={doctor.name}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              getDoctorInitials(doctor.name)
            )}
          </div>
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1 text-[11px] font-bold text-[#174ca7]">
              <BadgeCheck size={13} className="text-primary" aria-hidden="true" />
              {doctor.department?.name ?? "Verified Specialist"}
            </p>
            <h3 className="truncate text-[15px] font-extrabold text-navy">
              {doctor.name}
            </h3>
            {doctor.location && (
              <p className="inline-flex items-center gap-1 truncate text-[11px] font-medium text-[#58698b]">
                <MapPin size={11} aria-hidden="true" />
                {doctor.location}
              </p>
            )}
          </div>
        </div>

        <dl className="mt-4 space-y-2.5 text-[13px]">
          <div className="flex items-center justify-between gap-2">
            <dt className="font-medium text-[#58698b]">Date</dt>
            <dd className="font-bold text-navy">
              {selectedSlot ? formatSlotDateLabel(selectedSlot.date) : "—"}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="font-medium text-[#58698b]">Time</dt>
            <dd className="font-bold text-navy">
              {selectedSlot
                ? `${selectedSlot.startTime}–${selectedSlot.endTime}`
                : "—"}
            </dd>
          </div>
          {selectedSlot && (
            <div className="flex items-center justify-between gap-2">
              <dt className="font-medium text-[#58698b]">Timezone</dt>
              <dd className="font-semibold text-slate-ink">
                {selectedSlot.timezone}
              </dd>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <dt className="font-medium text-[#58698b]">Mode</dt>
            <dd className="text-right font-bold text-navy">
              {formatConsultationModesLabel(effectiveModes)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-[#eaf0fa] pt-3">
            <dt className="font-bold text-navy">Consultation Fee</dt>
            <dd className="text-[18px] font-extrabold text-navy">
              {displayedFee}
            </dd>
          </div>
        </dl>

        {submitError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-[#fecaca] bg-[#fef2f2] p-3 text-[12px] font-medium text-red-700"
          >
            <AlertCircle
              size={15}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <span>{submitError}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting || groupedDates.length === 0}
          className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-[14px] font-bold text-white shadow-sm transition-colors hover:bg-blue-800 focus-visible:outline disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
              Reserving Slot...
            </>
          ) : (
            "Reserve Appointment"
          )}
        </button>

        <p className="mt-2.5 text-center text-[11px] leading-relaxed text-[#58698b]">
          Submitting reserves this slot with status{" "}
          <strong className="font-semibold text-navy">PENDING_PAYMENT</strong>.
          No payment is charged on this page.
        </p>
      </aside>
    </form>
  );
}

export default function BookingClient({ doctorId }: BookingClientProps) {
  const { user, fetchWithAuth } = useAuth();
  const [isInitiatingPayment, setIsInitiatingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const initialDateParam = searchParams.get("date");
  const initialSlotParam = searchParams.get("slot");

  const [doctorRetry, setDoctorRetry] = useState(0);
  const [slotRefresh, setSlotRefresh] = useState(0);
  const [createdAppointment, setCreatedAppointment] =
    useState<SafeAppointment | null>(null);

  const normalizedId = doctorId.trim();
  // Demo profiles use named slugs from @/lib/doctors, not MongoDB ObjectIds.
  // Real specialist IDs keep the exact same ObjectId validation and API lookup.
  const demoProfile = useMemo(
    () => resolveDemoDoctorProfile(normalizedId),
    [normalizedId],
  );
  const isDemoProfile = demoProfile !== null;
  const isIdValid = isDemoProfile || isValidObjectId(normalizedId);
  const doctorKey = `${normalizedId}:${doctorRetry}`;
  const slotsKey = `${normalizedId}:${doctorRetry}:${slotRefresh}`;

  const [doctorState, setDoctorState] = useState<DoctorLoadState | null>(() =>
    demoProfile
      ? {
          key: doctorKey,
          status: "success",
          doctor: demoProfile.doctor,
        }
      : null,
  );
  const [slotsState, setSlotsState] = useState<SlotsLoadState | null>(() =>
    demoProfile
      ? {
          key: slotsKey,
          status: "success",
          slots: demoProfile.slots,
        }
      : null,
  );

  useEffect(() => {
    if (!isIdValid || isDemoProfile) {
      return;
    }

    const controller = new AbortController();

    async function loadDoctor() {
      try {
        const result = await fetchDoctorByIdRequest(
          normalizedId,
          controller.signal,
        );
        if (controller.signal.aborted) {
          return;
        }

        if (!result.ok) {
          if (result.status === 404 || result.code === "DOCTOR_NOT_FOUND") {
            setDoctorState({
              key: doctorKey,
              status: "not-found",
              message:
                "This specialist could not be found or is not accepting appointments.",
            });
          } else {
            setDoctorState({
              key: doctorKey,
              status: "error",
              message: result.message,
            });
          }
          return;
        }

        setDoctorState({
          key: doctorKey,
          status: "success",
          doctor: result.data.doctor,
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setDoctorState({
          key: doctorKey,
          status: "error",
          message:
            "Could not reach the CareSync server. Please check your connection and try again.",
        });
      }
    }

    void loadDoctor();

    return () => {
      controller.abort();
    };
  }, [doctorKey, isDemoProfile, isIdValid, normalizedId]);

  useEffect(() => {
    if (!isIdValid || isDemoProfile) {
      return;
    }

    const controller = new AbortController();

    async function loadSlots() {
      try {
        const result = await fetchAvailableSlotsRequest(
          normalizedId,
          { limit: 100 },
          controller.signal,
        );
        if (controller.signal.aborted) {
          return;
        }

        if (!result.ok) {
          setSlotsState({
            key: slotsKey,
            status: "error",
            message: result.message,
          });
          return;
        }

        const bookable = result.data.slots.filter(isSlotBookable);
        setSlotsState({
          key: slotsKey,
          status: "success",
          slots: bookable,
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setSlotsState({
          key: slotsKey,
          status: "error",
          message: "Could not load available appointment slots.",
        });
      }
    }

    void loadSlots();

    return () => {
      controller.abort();
    };
  }, [isDemoProfile, isIdValid, normalizedId, slotsKey]);

  if (!isIdValid) {
    return (
      <main className="mx-auto flex w-full max-w-[1140px] flex-1 flex-col items-center justify-center px-4 py-12 text-center sm:px-6">
        <div className="w-full max-w-md rounded-2xl border border-[#e3eaf6] bg-white p-7 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#fef2f2] text-red-600">
            <AlertCircle size={24} aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-[22px] font-extrabold text-navy">
            Invalid Specialist Link
          </h1>
          <p className="mt-2 text-[14px] text-[#58698b]">
            The doctor ID in this URL is not valid.
          </p>
          <div className="mt-6">
            <Link
              href={routes.specialistSearch}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-primary px-5 text-[14px] font-bold text-white hover:bg-blue-800"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Find Specialists
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const isDoctorLoading = !doctorState || doctorState.key !== doctorKey;
  if (isDoctorLoading) {
    return (
      <main
        aria-busy="true"
        aria-label="Loading booking page"
        className="mx-auto w-full max-w-[1140px] flex-1 px-4 py-5 sm:px-6 sm:py-7"
      >
        <div className="mb-4 h-4 w-56 animate-pulse rounded bg-[#e3eaf6]" />
        <div className="mb-2 h-8 w-60 animate-pulse rounded bg-[#e3eaf6]" />
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-5">
            <div className="h-48 animate-pulse rounded-2xl border border-[#e3eaf6] bg-white" />
            <div className="h-64 animate-pulse rounded-2xl border border-[#e3eaf6] bg-white" />
          </div>
          <div className="h-80 animate-pulse rounded-2xl border border-[#dce6f7] bg-white" />
        </div>
      </main>
    );
  }

  if (doctorState.status !== "success") {
    return (
      <main className="mx-auto flex w-full max-w-[1140px] flex-1 flex-col items-center justify-center px-4 py-12 text-center sm:px-6">
        <div className="w-full max-w-md rounded-2xl border border-[#e3eaf6] bg-white p-7 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#fef2f2] text-red-600">
            <AlertCircle size={24} aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-[22px] font-extrabold text-navy">
            {doctorState.status === "not-found"
              ? "Specialist Not Found"
              : "Unable to Load Booking"}
          </h1>
          <p className="mt-2 text-[14px] text-[#58698b]">
            {doctorState.message}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {doctorState.status === "error" && (
              <button
                type="button"
                onClick={() => setDoctorRetry((count) => count + 1)}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-primary px-5 text-[14px] font-bold text-white hover:bg-blue-800"
              >
                <RefreshCw size={15} aria-hidden="true" />
                Retry
              </button>
            )}
            <Link
              href={routes.specialistSearch}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#d6e0f0] bg-white px-5 text-[14px] font-bold text-navy hover:bg-[#f4f7fc]"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              Find Specialists
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const { doctor } = doctorState;

  // Honest PENDING_PAYMENT / UNPAID reservation confirmation screen
  if (createdAppointment) {
    const expiryLabel = formatExpiryTime(
      createdAppointment.reservationExpiresAt,
    );
    const feeLabel = formatConsultationFee(
      createdAppointment.feeMinorUnits,
      createdAppointment.currency,
    );

    return (
      <main className="mx-auto w-full max-w-[760px] flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="rounded-2xl border border-[#d6e4ff] bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#eef4ff] text-primary">
              <CheckCircle2 size={24} aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-[22px] font-extrabold tracking-[-0.02em] text-navy sm:text-[26px]">
                Appointment Slot Reserved
              </h1>
              <p className="mt-1 text-[14px] text-[#58698b]">
                Your appointment has been created and is{" "}
                <strong className="font-bold text-navy">
                  awaiting payment verification
                </strong>
                . No payment has been charged yet.
              </p>
            </div>
          </div>

          {/* Explicit status badges */}
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="inline-flex items-center rounded-full border border-[#fde68a] bg-[#fffbeb] px-3 py-1 text-[11px] font-bold text-[#92400e]">
              Appointment Status: {createdAppointment.status}
            </span>
            <span className="inline-flex items-center rounded-full border border-[#e3eaf6] bg-[#f8faff] px-3 py-1 text-[11px] font-bold text-slate-ink">
              Payment Status: {createdAppointment.paymentStatus}
            </span>
          </div>

          <dl className="mt-5 divide-y divide-[#eaf0fa] rounded-xl border border-[#e3eaf6] bg-[#f9fbff] px-4 text-[13px]">
            <div className="flex items-center justify-between gap-2 py-3">
              <dt className="font-medium text-[#58698b]">Specialist</dt>
              <dd className="font-bold text-navy">{doctor.name}</dd>
            </div>
            <div className="flex items-center justify-between gap-2 py-3">
              <dt className="font-medium text-[#58698b]">Date</dt>
              <dd className="font-bold text-navy">
                {formatSlotDateLabel(createdAppointment.date)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 py-3">
              <dt className="font-medium text-[#58698b]">Time</dt>
              <dd className="font-bold text-navy">
                {createdAppointment.startTime}–{createdAppointment.endTime} (
                {createdAppointment.timezone})
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 py-3">
              <dt className="font-medium text-[#58698b]">Consultation Mode</dt>
              <dd className="font-bold text-navy">
                {formatConsultationModeLabel(
                  createdAppointment.consultationMode,
                )}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 py-3">
              <dt className="font-medium text-[#58698b]">Patient</dt>
              <dd className="font-bold text-navy">
                {createdAppointment.patientName}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 py-3">
              <dt className="font-medium text-[#58698b]">Consultation Fee</dt>
              <dd className="font-extrabold text-navy">{feeLabel}</dd>
            </div>
            {expiryLabel && (
              <div className="flex items-center justify-between gap-2 py-3">
                <dt className="font-medium text-[#58698b]">Reservation Hold</dt>
                <dd className="font-semibold text-[#92400e]">
                  Expires {expiryLabel}
                </dd>
              </div>
            )}
          </dl>

          {createdAppointment.currency.toUpperCase() !== "BDT" && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[12px] font-medium text-red-700"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                This appointment uses{" "}
                <strong>{createdAppointment.currency.toUpperCase()}</strong> and
                cannot be paid with SSLCommerz. Please cancel it from your
                Patient Dashboard and rebook using a <strong>BDT</strong> slot.
              </span>
            </div>
          )}

          {paymentError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[12px] font-medium text-red-700"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{paymentError}</span>
            </div>
          )}

          <div
            role="note"
            className="mt-5 rounded-xl border border-[#fde68a] bg-[#fffbeb] px-4 py-3 text-[12px] leading-relaxed text-[#92400e]"
          >
            Your appointment is{" "}
            <strong className="font-bold">not confirmed</strong> until
            SSLCommerz verifies your payment on the server.
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={
                isInitiatingPayment ||
                createdAppointment.currency.toUpperCase() !== "BDT"
              }
              onClick={() => {
                if (isInitiatingPayment) return;
                if (createdAppointment.currency.toUpperCase() !== "BDT") {
                  setPaymentError(
                    `This appointment uses ${createdAppointment.currency.toUpperCase()} and cannot be paid with SSLCommerz. Please cancel it and rebook using a BDT slot.`,
                  );
                  return;
                }
                setIsInitiatingPayment(true);
                setPaymentError(null);
                void initiateSslcommerzPaymentRequest(
                  fetchWithAuth,
                  createdAppointment.id,
                ).then((result) => {
                  if (!result.ok) {
                    setIsInitiatingPayment(false);
                    setPaymentError(result.message);
                    return;
                  }
                  window.location.assign(result.data.gatewayUrl);
                });
              }}
              className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-5 text-[14px] font-bold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isInitiatingPayment && (
                <Loader2 size={15} className="animate-spin" aria-hidden="true" />
              )}
              {isInitiatingPayment
                ? "Redirecting to SSLCommerz…"
                : "Pay Now with SSLCommerz"}
            </button>
            <Link
              href={routes.patientDashboard}
              className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[#d6e0f0] bg-white px-5 text-[14px] font-bold text-navy transition-colors hover:bg-[#f4f7fc]"
            >
              Go to Patient Dashboard
            </Link>
            <Link
              href={doctorDetailsRoute(doctor.id)}
              className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[#d6e0f0] bg-white px-5 text-[14px] font-bold text-navy transition-colors hover:bg-[#f4f7fc]"
            >
              Back to Specialist Profile
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const isSlotsLoading = !slotsState || slotsState.key !== slotsKey;

  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 py-5 sm:px-6 sm:py-7">
      <nav
        aria-label="Breadcrumb"
        className="mb-4 flex flex-wrap items-center gap-2 text-[12px] font-medium text-[#58698b]"
      >
        <Link
          href={routes.specialistSearch}
          className="transition-colors hover:text-primary"
        >
          Find Specialists
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={doctorDetailsRoute(doctor.id)}
          className="inline-flex items-center gap-1 font-semibold text-primary hover:text-blue-800"
        >
          <ArrowLeft size={13} aria-hidden="true" />
          {doctor.name}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-semibold text-navy">Book Appointment</span>
      </nav>

      <header className="mb-5">
        <h1 className="text-[24px] font-extrabold tracking-[-0.025em] text-navy sm:text-[28px]">
          Book Appointment
        </h1>
        <p className="mt-1 text-[14px] text-[#58698b]">
          Reserve a live consultation slot with{" "}
          <strong className="font-bold text-navy">{doctor.name}</strong>.
        </p>
        {isDemoProfile && (
          <p className="mt-2 text-[12px] text-[#58698b]">
            Demo profile: slot selection and consultation fees are illustrative.
            Live appointment reservations require a verified specialist from the
            directory.
          </p>
        )}
      </header>

      {isSlotsLoading ? (
        <div
          aria-busy="true"
          className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]"
        >
          <div className="space-y-5">
            <div className="h-48 animate-pulse rounded-2xl border border-[#e3eaf6] bg-white" />
            <div className="h-32 animate-pulse rounded-2xl border border-[#e3eaf6] bg-white" />
            <div className="h-64 animate-pulse rounded-2xl border border-[#e3eaf6] bg-white" />
          </div>
          <div className="h-80 animate-pulse rounded-2xl border border-[#dce6f7] bg-white" />
        </div>
      ) : slotsState.status === "error" ? (
        <div className="rounded-2xl border border-[#fecaca] bg-white p-6 text-center">
          <AlertCircle
            size={28}
            className="mx-auto text-red-600"
            aria-hidden="true"
          />
          <h2 className="mt-3 text-[17px] font-extrabold text-navy">
            Could Not Load Available Slots
          </h2>
          <p className="mt-1 text-[13px] text-[#58698b]">
            {slotsState.message}
          </p>
          <button
            type="button"
            onClick={() => setSlotRefresh((count) => count + 1)}
            className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-primary px-5 text-[13px] font-bold text-white hover:bg-blue-800"
          >
            <RefreshCw size={14} aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : (
        <PatientBookingForm
          key={`${doctor.id}:${user?.id ?? "guest"}:${slotRefresh}`}
          doctor={doctor}
          slots={slotsState.slots}
          initialDateParam={initialDateParam}
          initialSlotParam={initialSlotParam}
          defaultPatientName={user?.name ?? ""}
          defaultPatientEmail={user?.email ?? ""}
          onSlotConflict={() => setSlotRefresh((count) => count + 1)}
          onRefreshSlots={() => setSlotRefresh((count) => count + 1)}
          onSuccess={(appointment) => setCreatedAppointment(appointment)}
        />
      )}
    </main>
  );
}
