"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  AlertTriangle,
  Award,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  Loader2,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  Stethoscope,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  formatConsultationModeLabel,
  type ConsultationMode,
} from "@/lib/booking";
import {
  SUPPORTED_CURRENCIES,
  type SupportedCurrency,
} from "@/lib/doctor-directory";
import {
  fetchOwnDoctorProfileRequest,
  submitOwnDoctorProfileRequest,
  updateOwnDoctorProfileRequest,
  type CertificationEntry,
  type DoctorOwnProfileResponseData,
  type EducationEntry,
  type ProfileVerificationStatus,
  type ProfessionalProfileInput,
} from "@/lib/doctor-profile";

interface EducationRow {
  key: string;
  degrees: string;
  institution: string;
  passingYear: string;
}

interface CertificationRow {
  key: string;
  certificationName: string;
  issuingAuthority: string;
  issueYear: string;
}

interface ProfileFormState {
  designation: string;
  biography: string;
  yearsOfExperience: string;
  specialties: string;
  conditionsTreated: string;
  languages: string;
  education: EducationRow[];
  certifications: CertificationRow[];
  bmdcRegistrationNumber: string;
  supportingDocumentUrl: string;
  hospitalName: string;
  hospitalAddress: string;
  hospitalPosition: string;
  consultationFee: string;
  consultationCurrency: SupportedCurrency;
  consultationDuration: string;
  consultationModes: ConsultationMode[];
}

interface FormValidationErrors {
  designation?: string;
  biography?: string;
  yearsOfExperience?: string;
  specialties?: string;
  conditionsTreated?: string;
  languages?: string;
  education?: string;
  certifications?: string;
  bmdcRegistrationNumber?: string;
  supportingDocumentUrl?: string;
  hospitalName?: string;
  hospitalAddress?: string;
  hospitalPosition?: string;
  consultationFee?: string;
  consultationDuration?: string;
  consultationModes?: string;
  general?: string;
}

interface NoticeState {
  type: "success" | "error";
  message: string;
}

const STATUS_META: Readonly<
  Record<
    ProfileVerificationStatus,
    { label: string; badgeClass: string; description: string }
  >
> = {
  NOT_SUBMITTED: {
    label: "NOT_SUBMITTED",
    badgeClass: "border border-[#d6e2f5] bg-[#f1f5fb] text-[#475569]",
    description:
      "You are editing your draft. Save your details and submit when ready for admin verification.",
  },
  PENDING: {
    label: "PENDING",
    badgeClass: "border border-amber-200 bg-amber-50 text-amber-800",
    description:
      "Your submitted professional profile is awaiting administrator review. Editing it will reset it to NOT_SUBMITTED.",
  },
  APPROVED: {
    label: "APPROVED",
    badgeClass: "border border-emerald-200 bg-emerald-50 text-emerald-700",
    description:
      "Your approved professional profile is published on public doctor pages. Editing it resets verification to NOT_SUBMITTED, while your previously approved public snapshot remains published until a new submission is approved.",
  },
  REJECTED: {
    label: "REJECTED",
    badgeClass: "border border-[#f1b8c2] bg-[#fff1f3] text-[#98263d]",
    description:
      "An administrator requested changes. Review the rejection reason, edit your draft, and submit again.",
  },
};

const CONSULTATION_MODES: readonly ConsultationMode[] = ["video", "in-person"];
const INPUT_CLASS =
  "w-full rounded-lg border border-[#d6e2f5] bg-white px-3 py-2 text-[13px] font-medium text-navy outline-none transition-colors placeholder:text-[#8697b3] focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-[#f4f7fc] disabled:text-[#4f6185]";
const LABEL_CLASS =
  "mb-1.5 block text-[12px] font-bold text-navy";

function createRowKey(): string {
  return `row-${Math.random().toString(36).slice(2, 10)}`;
}

function formatDate(isoDate: string | undefined): string | null {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function splitList(raw: string): string[] {
  return raw
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .filter((item, index, all) => all.findIndex((x) => x.toLowerCase() === item.toLowerCase()) === index);
}

function isHttpsDocumentUrl(raw: string): boolean {
  if (raw.trim().length === 0 || raw.trim().length > 500) return false;
  try {
    return new URL(raw.trim()).protocol === "https:";
  } catch {
    return false;
  }
}

function formFromProfile(
  profile: DoctorOwnProfileResponseData | null,
): ProfileFormState {
  const draft = profile?.draft ?? {};
  const consultation = draft.consultationInfo;
  const fee =
    consultation?.consultationFee ??
    (consultation?.consultationFeeMinorUnits !== undefined
      ? Number((consultation.consultationFeeMinorUnits / 100).toFixed(2))
      : undefined);

  return {
    designation: draft.designation ?? "",
    biography: draft.biography ?? "",
    yearsOfExperience:
      draft.yearsOfExperience !== undefined ? String(draft.yearsOfExperience) : "",
    specialties: (draft.specialties ?? []).join(", "),
    conditionsTreated: (draft.conditionsTreated ?? []).join(", "),
    languages: (draft.languages ?? []).join(", "),
    education: (draft.education ?? []).map((entry) => ({
      key: createRowKey(),
      degrees: entry.degrees,
      institution: entry.institution,
      passingYear: String(entry.passingYear),
    })),
    certifications: (draft.certifications ?? []).map((entry) => ({
      key: createRowKey(),
      certificationName: entry.certificationName,
      issuingAuthority: entry.issuingAuthority,
      issueYear: String(entry.issueYear),
    })),
    bmdcRegistrationNumber: draft.bmdcCredentials?.registrationNumber ?? "",
    supportingDocumentUrl: draft.bmdcCredentials?.supportingDocumentUrl ?? "",
    hospitalName: draft.hospitalInfo?.hospitalName ?? "",
    hospitalAddress: draft.hospitalInfo?.hospitalAddress ?? "",
    hospitalPosition: draft.hospitalInfo?.position ?? "",
    consultationFee: fee !== undefined ? String(fee) : "",
    consultationCurrency: consultation?.consultationCurrency ?? "BDT",
    consultationDuration:
      consultation?.consultationDuration !== undefined
        ? String(consultation.consultationDuration)
        : "",
    consultationModes: [...(consultation?.consultationModes ?? [])],
  };
}

function validateListField(
  raw: string,
  field: "specialties" | "conditionsTreated" | "languages",
): { items: string[]; error?: string } {
  const limits = {
    specialties: { maxItems: 20, maxLength: 80, label: "Specialties" },
    conditionsTreated: { maxItems: 30, maxLength: 100, label: "Conditions treated" },
    languages: { maxItems: 15, maxLength: 50, label: "Languages" },
  } as const;
  const config = limits[field];
  const items = splitList(raw);
  if (items.length > config.maxItems) {
    return {
      items,
      error: `${config.label} cannot contain more than ${config.maxItems} items.`,
    };
  }
  const tooLong = items.find((item) => item.length > config.maxLength);
  if (tooLong) {
    return {
      items,
      error: `Each ${config.label.toLowerCase()} item must be at most ${config.maxLength} characters.`,
    };
  }
  return { items };
}

function validateForm(
  form: ProfileFormState,
  options: { forSubmission: boolean },
): { errors: FormValidationErrors; payload: ProfessionalProfileInput } {
  const errors: FormValidationErrors = {};
  const maxYear = new Date().getUTCFullYear() + 1;
  const designation = form.designation.trim();
  const biography = form.biography.trim();
  const bmdcRegistrationNumber = form.bmdcRegistrationNumber.trim();
  const supportingDocumentUrl = form.supportingDocumentUrl.trim();

  if (designation.length > 150) {
    errors.designation = "Designation must be at most 150 characters.";
  } else if (designation.length > 0 && designation.length < 2) {
    errors.designation = "Designation must be at least 2 characters.";
  } else if (options.forSubmission && designation.length < 2) {
    errors.designation = "Designation must be at least 2 characters before submitting.";
  }

  if (biography.length > 3000) {
    errors.biography = "Biography must be at most 3,000 characters.";
  } else if (biography.length > 0 && biography.length < 20) {
    errors.biography = "Biography must be at least 20 characters.";
  } else if (options.forSubmission && biography.length < 20) {
    errors.biography =
      "Biography must be at least 20 characters before submitting.";
  }

  let yearsOfExperience: number | undefined;
  if (form.yearsOfExperience.trim().length > 0) {
    const parsed = Number(form.yearsOfExperience.trim());
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 80) {
      errors.yearsOfExperience = "Years of experience must be an integer between 0 and 80.";
    } else {
      yearsOfExperience = parsed;
    }
  }

  const specialties = validateListField(form.specialties, "specialties");
  const conditionsTreated = validateListField(form.conditionsTreated, "conditionsTreated");
  const languages = validateListField(form.languages, "languages");
  if (specialties.error) errors.specialties = specialties.error;
  if (conditionsTreated.error) errors.conditionsTreated = conditionsTreated.error;
  if (languages.error) errors.languages = languages.error;

  const education: EducationEntry[] = [];
  if (form.education.length > 20) {
    errors.education = "At most 20 education entries are allowed.";
  } else {
    for (const row of form.education) {
      const degrees = row.degrees.trim();
      const institution = row.institution.trim();
      const passingYear = Number(row.passingYear.trim());
      if (
        degrees.length === 0 ||
        degrees.length > 150 ||
        institution.length === 0 ||
        institution.length > 200 ||
        row.passingYear.trim().length === 0 ||
        !Number.isInteger(passingYear) ||
        passingYear < 1950 ||
        passingYear > maxYear
      ) {
        errors.education = `Each education entry needs degrees (max 150 chars), institution (max 200 chars), and a passing year between 1950 and ${maxYear}.`;
        break;
      }
      education.push({ degrees, institution, passingYear });
    }
  }

  const certifications: CertificationEntry[] = [];
  if (form.certifications.length > 25) {
    errors.certifications = "At most 25 certification entries are allowed.";
  } else {
    for (const row of form.certifications) {
      const certificationName = row.certificationName.trim();
      const issuingAuthority = row.issuingAuthority.trim();
      const issueYear = Number(row.issueYear.trim());
      if (
        certificationName.length === 0 ||
        certificationName.length > 200 ||
        issuingAuthority.length === 0 ||
        issuingAuthority.length > 200 ||
        row.issueYear.trim().length === 0 ||
        !Number.isInteger(issueYear) ||
        issueYear < 1950 ||
        issueYear > maxYear
      ) {
        errors.certifications = `Each certification needs a name, issuing authority, and an issue year between 1950 and ${maxYear}.`;
        break;
      }
      certifications.push({ certificationName, issuingAuthority, issueYear });
    }
  }

  if (
    bmdcRegistrationNumber.length > 0 &&
    !/^[A-Za-z0-9\-\/\s]{3,60}$/.test(bmdcRegistrationNumber)
  ) {
    errors.bmdcRegistrationNumber =
      "BMDC registration number must be 3–60 characters using letters, numbers, spaces, hyphens, or slashes.";
  }
  if (supportingDocumentUrl.length > 0 && !isHttpsDocumentUrl(supportingDocumentUrl)) {
    errors.supportingDocumentUrl =
      "Supporting document URL must be a valid https:// link of at most 500 characters.";
  }

  const hospitalName = form.hospitalName.trim();
  const hospitalAddress = form.hospitalAddress.trim();
  const hospitalPosition = form.hospitalPosition.trim();
  if (hospitalName.length > 200) errors.hospitalName = "Hospital name must be at most 200 characters.";
  if (hospitalAddress.length > 300) errors.hospitalAddress = "Hospital address must be at most 300 characters.";
  if (hospitalPosition.length > 150) errors.hospitalPosition = "Position must be at most 150 characters.";

  const feeRaw = form.consultationFee.trim();
  let consultationFee: number | undefined;
  if (feeRaw.length > 0) {
    if (!/^\d+(?:\.\d{1,2})?$/.test(feeRaw)) {
      errors.consultationFee =
        "Consultation fee must be a positive number with at most 2 decimal places.";
    } else {
      const parsedFee = Number(feeRaw);
      if (!Number.isFinite(parsedFee) || parsedFee <= 0) {
        errors.consultationFee =
          "Consultation fee must be a positive finite number.";
      } else if (parsedFee > 1_000_000) {
        errors.consultationFee =
          "Consultation fee cannot exceed 1,000,000.";
      } else if (!Number.isSafeInteger(Math.round(parsedFee * 100))) {
        errors.consultationFee =
          "Consultation fee value is too large.";
      } else {
        consultationFee = parsedFee;
      }
    }
  }

  const durationRaw = form.consultationDuration.trim();
  let consultationDuration: number | undefined;
  if (durationRaw.length > 0) {
    const parsed = Number(durationRaw);
    if (!Number.isInteger(parsed) || parsed < 5 || parsed > 240) {
      errors.consultationDuration =
        "Consultation duration must be an integer between 5 and 240 minutes.";
    } else {
      consultationDuration = parsed;
    }
  }

  const hasConsultationInput =
    consultationFee !== undefined ||
    consultationDuration !== undefined ||
    form.consultationModes.length > 0;
  if (hasConsultationInput && form.consultationModes.length === 0) {
    errors.consultationModes = "Select at least one consultation mode.";
  }

  if (options.forSubmission) {
    const hasValidEducation = education.length > 0;
    const hasBmdc = bmdcRegistrationNumber.length >= 3 && !errors.bmdcRegistrationNumber;
    if (!hasValidEducation && !hasBmdc) {
      errors.general =
        "Before submitting, provide at least one complete education entry or a valid BMDC registration number.";
    }
  }

  const payload: ProfessionalProfileInput = {
    designation,
    biography,
    ...(yearsOfExperience !== undefined ? { yearsOfExperience } : {}),
    specialties: specialties.items,
    conditionsTreated: conditionsTreated.items,
    languages: languages.items,
    education,
    certifications,
    bmdcCredentials: {
      registrationNumber: bmdcRegistrationNumber,
      supportingDocumentUrl,
    },
    hospitalInfo: {
      hospitalName,
      hospitalAddress,
      position: hospitalPosition,
    },
  };

  if (hasConsultationInput) {
    payload.consultationInfo = {
      ...(consultationFee !== undefined ? { consultationFee } : {}),
      consultationCurrency: form.consultationCurrency,
      ...(consultationDuration !== undefined ? { consultationDuration } : {}),
      consultationModes: [...form.consultationModes],
    };
  }

  return { errors, payload };
}

function FieldShell({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className={LABEL_CLASS}>
        {label}
      </label>
      {children}
      {hint && !error && (
        <p className="mt-1 text-[11px] font-medium text-[#64748b]">{hint}</p>
      )}
      {error && (
        <p
          id={htmlFor ? `${htmlFor}-error` : undefined}
          role="alert"
          className="mt-1 text-[11.5px] font-semibold text-[#98263d]"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export default function OperatorProfessionalProfileSection() {
  const { fetchWithAuth } = useAuth();
  const rowKeyCounter = useRef(0);

  const [profile, setProfile] = useState<DoctorOwnProfileResponseData | null>(null);
  const [form, setForm] = useState<ProfileFormState>(formFromProfile(null));
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [isEditing, setIsEditing] = useState(false);
  const [showEditConfirm, setShowEditConfirm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshingStatus, setIsRefreshingStatus] = useState(false);
  const [errors, setErrors] = useState<FormValidationErrors>({});
  const [notice, setNotice] = useState<NoticeState | null>(null);

  const nextRowKey = () => {
    rowKeyCounter.current += 1;
    return `row-${rowKeyCounter.current}`;
  };

  const applyProfile = useCallback((next: DoctorOwnProfileResponseData) => {
    setProfile(next);
    setForm(formFromProfile(next));
    setIsEditing(next.verificationStatus === "NOT_SUBMITTED");
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const result = await fetchOwnDoctorProfileRequest(
          fetchWithAuth,
          controller.signal,
        );
        if (controller.signal.aborted) return;

        if (!result.ok) {
          setLoadError(result.message);
          setIsLoading(false);
          return;
        }

        applyProfile(result.data);
        setIsLoading(false);
      } catch (error) {
        if (
          controller.signal.aborted ||
          (error instanceof DOMException && error.name === "AbortError")
        ) {
          return;
        }
        setLoadError("Could not load your professional profile from the server.");
        setIsLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [applyProfile, fetchWithAuth, reloadTick]);

  function handleRetryLoad() {
    setIsLoading(true);
    setLoadError(null);
    setReloadTick((tick) => tick + 1);
  }

  // Close the edit confirmation dialog on Escape unless a request is in flight.
  useEffect(() => {
    if (!showEditConfirm || isSaving || isSubmitting) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowEditConfirm(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [showEditConfirm, isSaving, isSubmitting]);

  function updateField<K extends keyof ProfileFormState>(
    key: K,
    value: ProfileFormState[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined, general: undefined }));
    if (notice?.type === "error") setNotice(null);
  }

  function toggleMode(mode: ConsultationMode) {
    setForm((prev) => ({
      ...prev,
      consultationModes: prev.consultationModes.includes(mode)
        ? prev.consultationModes.filter((item) => item !== mode)
        : [...prev.consultationModes, mode],
    }));
    setErrors((prev) => ({ ...prev, consultationModes: undefined }));
  }

  function addEducationRow() {
    const key = nextRowKey();
    setForm((prev) => ({
      ...prev,
      education: [
        ...prev.education,
        { key, degrees: "", institution: "", passingYear: "" },
      ],
    }));
    setErrors((prev) => ({ ...prev, education: undefined }));
  }

  function addCertificationRow() {
    const key = nextRowKey();
    setForm((prev) => ({
      ...prev,
      certifications: [
        ...prev.certifications,
        {
          key,
          certificationName: "",
          issuingAuthority: "",
          issueYear: "",
        },
      ],
    }));
    setErrors((prev) => ({ ...prev, certifications: undefined }));
  }

  async function reloadProfileFromBackend(): Promise<DoctorOwnProfileResponseData | null> {
    const fresh = await fetchOwnDoctorProfileRequest(fetchWithAuth);
    if (!fresh.ok) {
      setNotice({ type: "error", message: fresh.message });
      return null;
    }
    applyProfile(fresh.data);
    return fresh.data;
  }

  async function handleSaveDraft(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (isSaving || isSubmitting || !isEditing) return;

    const { errors: validationErrors, payload } = validateForm(form, {
      forSubmission: false,
    });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      setNotice({
        type: "error",
        message: "Please fix the highlighted fields before saving your draft.",
      });
      return;
    }

    setIsSaving(true);
    setNotice(null);
    try {
      const result = await updateOwnDoctorProfileRequest(fetchWithAuth, payload);
      if (!result.ok) {
        setNotice({ type: "error", message: result.message });
        return;
      }

      applyProfile(result.data);
      setNotice({
        type: "success",
        message: `${result.message} Current verification status: ${result.data.verificationStatus}.`,
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSubmitForVerification() {
    const currentStatus = profile?.verificationStatus ?? "NOT_SUBMITTED";
    if (
      isSaving ||
      isSubmitting ||
      currentStatus === "PENDING" ||
      currentStatus === "APPROVED"
    ) {
      return;
    }

    const { errors: validationErrors, payload } = validateForm(form, {
      forSubmission: true,
    });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      setNotice({
        type: "error",
        message:
          "Your draft is incomplete. Fix the highlighted fields and save before submitting.",
      });
      return;
    }

    setIsSubmitting(true);
    setNotice(null);
    try {
      if (isEditing) {
        const saveResult = await updateOwnDoctorProfileRequest(
          fetchWithAuth,
          payload,
        );
        if (!saveResult.ok) {
          setNotice({ type: "error", message: saveResult.message });
          return;
        }
        applyProfile(saveResult.data);
      }

      const result = await submitOwnDoctorProfileRequest(fetchWithAuth);
      if (!result.ok) {
        // Surface the exact backend error (INCOMPLETE_PROFILE, 409, 429, …)
        // without retrying automatically.
        setNotice({ type: "error", message: result.message });
        return;
      }

      applyProfile(result.data);
      setNotice({
        type: "success",
        message: `${result.message} Current verification status: ${result.data.verificationStatus}.`,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRefreshStatus() {
    if (isRefreshingStatus) return;
    setIsRefreshingStatus(true);
    try {
      const fresh = await reloadProfileFromBackend();
      if (!fresh) return;
      setNotice({
        type: "success",
        message: `Profile and verification status refreshed: ${fresh.verificationStatus}.`,
      });
    } finally {
      setIsRefreshingStatus(false);
    }
  }

  function handleCancelEdit() {
    if (isSaving || isSubmitting) return;
    setForm(formFromProfile(profile));
    setErrors({});
    setNotice(null);
    setIsEditing(false);
  }

  const status = profile?.verificationStatus ?? "NOT_SUBMITTED";
  const statusMeta = STATUS_META[status];
  const submittedDate = formatDate(profile?.submittedAt);
  const reviewedDate = formatDate(profile?.reviewedAt);
  const approvedDate = formatDate(profile?.approvedAt);
  const isBusy = isSaving || isSubmitting || isRefreshingStatus;

  if (isLoading) {
    return (
      <section className="rounded-2xl border border-[#e3eaf6] bg-white p-5 sm:p-6">
        <h2 className="text-[17px] font-extrabold text-navy">
          Professional Profile
        </h2>
        <div
          aria-busy="true"
          className="mt-5 flex items-center justify-center gap-2.5 rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] px-5 py-14 text-[13px] font-medium text-slate-ink"
        >
          <Loader2 size={18} className="animate-spin text-primary" aria-hidden="true" />
          Loading your professional profile…
        </div>
      </section>
    );
  }

  if (loadError && !profile) {
    return (
      <section className="rounded-2xl border border-[#e3eaf6] bg-white p-5 sm:p-6">
        <h2 className="text-[17px] font-extrabold text-navy">
          Professional Profile
        </h2>
        <div className="mt-5 rounded-xl border border-[#f1b8c2] bg-[#fff1f3] px-5 py-10 text-center">
          <AlertCircle size={28} className="mx-auto text-[#c93855]" aria-hidden="true" />
          <p className="mt-3 text-[14px] font-bold text-[#98263d]">
            Could not load your professional profile
          </p>
          <p className="mt-1 text-[12.5px] text-[#98263d]/90">{loadError}</p>
          <button
            type="button"
            onClick={handleRetryLoad}
            className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e3a3b0] bg-white px-4 py-2 text-[12.5px] font-bold text-[#98263d] hover:bg-[#fff7f8]"
          >
            <RefreshCw size={14} aria-hidden="true" />
            Try again
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-5">
      {/* Status header */}
      <div className="rounded-2xl border border-[#e3eaf6] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-[17px] font-extrabold text-navy">
                Professional Profile
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${statusMeta.badgeClass}`}
              >
                <BadgeCheck size={12} aria-hidden="true" />
                {statusMeta.label}
              </span>
            </div>
            <p className="mt-1.5 text-[13px] text-slate-ink">
              {statusMeta.description}
            </p>
            <p className="mt-2 text-[11.5px] font-medium text-[#64748b]">
              Professional profile verification is separate from your operator
              account approval status. You can edit and submit this profile
              regardless of your account approval state.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleRefreshStatus()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#dce6f7] bg-[#f8faff] px-3.5 py-2 text-[12.5px] font-bold text-navy transition-colors hover:bg-[#eef4ff] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={14}
                className={isRefreshingStatus ? "animate-spin text-primary" : undefined}
                aria-hidden="true"
              />
              Refresh status
            </button>
            {!isEditing && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setShowEditConfirm(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-[12.5px] font-bold text-white shadow-sm transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Edit Profile
              </button>
            )}
          </div>
        </div>

        {/* Verification timeline */}
        {(submittedDate || reviewedDate || approvedDate || profile?.rejectionReason) && (
          <div className="mt-4 grid gap-2.5 border-t border-[#edf2fb] pt-4 sm:grid-cols-3">
            <StatusDate
              icon={Send}
              label="Submitted"
              value={submittedDate}
            />
            <StatusDate
              icon={Clock}
              label="Reviewed"
              value={reviewedDate}
            />
            <StatusDate
              icon={BadgeCheck}
              label="Approved"
              value={approvedDate}
            />
          </div>
        )}

        {profile?.rejectionReason && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#f1b8c2] bg-[#fff1f3] p-3.5 text-[12.5px] font-medium text-[#98263d]"
          >
            <ShieldAlert size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-extrabold">Rejection reason</p>
              <p className="mt-0.5 leading-relaxed">{profile.rejectionReason}</p>
            </div>
          </div>
        )}

        {status === "APPROVED" && profile?.approvedPublicProfile?.verifiedAt && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-[12.5px] font-medium text-emerald-900">
            <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
            <p>
              Your approved professional profile is published to patients
              (verified {formatDate(profile.approvedPublicProfile.verifiedAt) ?? "—"}).
            </p>
          </div>
        )}
      </div>

      {notice && (
        <div
          role={notice.type === "error" ? "alert" : "status"}
          className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-[13px] font-medium ${
            notice.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-[#f1b8c2] bg-[#fff1f3] text-[#98263d]"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {notice.type === "success" ? (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
            ) : (
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-[#c93855]" aria-hidden="true" />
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

      {errors.general && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[#f1b8c2] bg-[#fff1f3] px-4 py-3 text-[12.5px] font-semibold text-[#98263d]"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p>{errors.general}</p>
        </div>
      )}

      <form onSubmit={(event) => void handleSaveDraft(event)} className="space-y-5">
        {/* Professional Information */}
        <ProfileCard
          title="Professional Information"
          subtitle="Tell patients about your practice, expertise, and experience."
          icon={Stethoscope}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <FieldShell
              label="Designation *"
              htmlFor="pp-designation"
              error={errors.designation}
              hint="At least 2 characters, e.g. Senior Cardiologist."
            >
              <input
                id="pp-designation"
                type="text"
                maxLength={150}
                value={form.designation}
                disabled={!isEditing || isBusy}
                onChange={(e) => updateField("designation", e.currentTarget.value)}
                aria-invalid={Boolean(errors.designation)}
                aria-describedby={errors.designation ? "pp-designation-error" : undefined}
                placeholder="e.g. Consultant Cardiologist"
                className={INPUT_CLASS}
              />
            </FieldShell>

            <FieldShell
              label="Years of Experience"
              htmlFor="pp-experience"
              error={errors.yearsOfExperience}
              hint="Whole number between 0 and 80."
            >
              <input
                id="pp-experience"
                type="text"
                inputMode="numeric"
                value={form.yearsOfExperience}
                disabled={!isEditing || isBusy}
                onChange={(e) => updateField("yearsOfExperience", e.currentTarget.value)}
                aria-invalid={Boolean(errors.yearsOfExperience)}
                placeholder="e.g. 12"
                className={INPUT_CLASS}
              />
            </FieldShell>
          </div>

          <div className="mt-4">
            <FieldShell
              label="Biography *"
              htmlFor="pp-biography"
              error={errors.biography}
              hint="At least 20 characters before submission (max 3,000)."
            >
              <textarea
                id="pp-biography"
                rows={5}
                maxLength={3000}
                value={form.biography}
                disabled={!isEditing || isBusy}
                onChange={(e) => updateField("biography", e.currentTarget.value)}
                aria-invalid={Boolean(errors.biography)}
                placeholder="Describe your clinical focus, approach to care, and background…"
                className={`${INPUT_CLASS} resize-y leading-relaxed`}
              />
            </FieldShell>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <FieldShell
              label="Specialties"
              htmlFor="pp-specialties"
              error={errors.specialties}
              hint="Comma-separated, up to 20 items."
            >
              <input
                id="pp-specialties"
                type="text"
                value={form.specialties}
                disabled={!isEditing || isBusy}
                onChange={(e) => updateField("specialties", e.currentTarget.value)}
                aria-invalid={Boolean(errors.specialties)}
                placeholder="Preventive Cardiology, Hypertension"
                className={INPUT_CLASS}
              />
            </FieldShell>
            <FieldShell
              label="Conditions Treated"
              htmlFor="pp-conditions"
              error={errors.conditionsTreated}
              hint="Comma-separated, up to 30 items."
            >
              <input
                id="pp-conditions"
                type="text"
                value={form.conditionsTreated}
                disabled={!isEditing || isBusy}
                onChange={(e) => updateField("conditionsTreated", e.currentTarget.value)}
                aria-invalid={Boolean(errors.conditionsTreated)}
                placeholder="Hypertension, Chest pain"
                className={INPUT_CLASS}
              />
            </FieldShell>
            <FieldShell
              label="Languages"
              htmlFor="pp-languages"
              error={errors.languages}
              hint="Comma-separated, up to 15 items."
            >
              <input
                id="pp-languages"
                type="text"
                value={form.languages}
                disabled={!isEditing || isBusy}
                onChange={(e) => updateField("languages", e.currentTarget.value)}
                aria-invalid={Boolean(errors.languages)}
                placeholder="Bengali, English"
                className={INPUT_CLASS}
              />
            </FieldShell>
          </div>
        </ProfileCard>

        {/* Education */}
        <ProfileCard
          title="Education & Qualifications"
          subtitle="Add at least one education entry or a valid BMDC registration number before submitting."
          icon={GraduationCap}
        >
          {form.education.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] px-4 py-5 text-center text-[12.5px] font-medium text-slate-ink">
              No education entries added yet.
            </p>
          ) : (
            <div className="space-y-3">
              {form.education.map((row, index) => (
                <div
                  key={row.key}
                  className="rounded-xl border border-[#e8eef8] bg-[#f9fbff] p-4"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <p className="text-[12px] font-extrabold text-navy">
                      Education #{index + 1}
                    </p>
                    {isEditing && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            education: prev.education.filter((item) => item.key !== row.key),
                          }))
                        }
                        aria-label={`Remove education entry ${index + 1}`}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11.5px] font-bold text-[#98263d] hover:bg-[#fff1f3] disabled:opacity-60"
                      >
                        <Trash2 size={13} aria-hidden="true" />
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <FieldShell label="Degrees" htmlFor={`pp-edu-degrees-${row.key}`}>
                      <input
                        id={`pp-edu-degrees-${row.key}`}
                        type="text"
                        maxLength={150}
                        value={row.degrees}
                        disabled={!isEditing || isBusy}
                        onChange={(e) => {
                          const value = e.currentTarget.value;
                          setForm((prev) => ({
                            ...prev,
                            education: prev.education.map((item) =>
                              item.key === row.key ? { ...item, degrees: value } : item,
                            ),
                          }));
                        }}
                        placeholder="MBBS, MD (Cardiology)"
                        className={INPUT_CLASS}
                      />
                    </FieldShell>
                    <FieldShell label="Institution" htmlFor={`pp-edu-institution-${row.key}`}>
                      <input
                        id={`pp-edu-institution-${row.key}`}
                        type="text"
                        maxLength={200}
                        value={row.institution}
                        disabled={!isEditing || isBusy}
                        onChange={(e) => {
                          const value = e.currentTarget.value;
                          setForm((prev) => ({
                            ...prev,
                            education: prev.education.map((item) =>
                              item.key === row.key ? { ...item, institution: value } : item,
                            ),
                          }));
                        }}
                        placeholder="Dhaka Medical College"
                        className={INPUT_CLASS}
                      />
                    </FieldShell>
                    <FieldShell label="Passing Year" htmlFor={`pp-edu-year-${row.key}`}>
                      <input
                        id={`pp-edu-year-${row.key}`}
                        type="text"
                        inputMode="numeric"
                        value={row.passingYear}
                        disabled={!isEditing || isBusy}
                        onChange={(e) => {
                          const value = e.currentTarget.value;
                          setForm((prev) => ({
                            ...prev,
                            education: prev.education.map((item) =>
                              item.key === row.key ? { ...item, passingYear: value } : item,
                            ),
                          }));
                        }}
                        placeholder="2014"
                        className={INPUT_CLASS}
                      />
                    </FieldShell>
                  </div>
                </div>
              ))}
            </div>
          )}
          {errors.education && (
            <p role="alert" className="mt-2 text-[11.5px] font-semibold text-[#98263d]">
              {errors.education}
            </p>
          )}
          {isEditing && (
            <button
              type="button"
              disabled={isBusy || form.education.length >= 20}
              onClick={addEducationRow}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#d6e2f5] bg-white px-3.5 py-2 text-[12px] font-bold text-primary transition-colors hover:bg-[#eef4ff] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus size={14} aria-hidden="true" />
              Add Education
            </button>
          )}
        </ProfileCard>

        {/* Certifications */}
        <ProfileCard
          title="Certifications"
          subtitle="Optional professional certifications and training credentials."
          icon={Award}
        >
          {form.certifications.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] px-4 py-5 text-center text-[12.5px] font-medium text-slate-ink">
              No certifications added yet.
            </p>
          ) : (
            <div className="space-y-3">
              {form.certifications.map((row, index) => (
                <div
                  key={row.key}
                  className="rounded-xl border border-[#e8eef8] bg-[#f9fbff] p-4"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <p className="text-[12px] font-extrabold text-navy">
                      Certification #{index + 1}
                    </p>
                    {isEditing && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            certifications: prev.certifications.filter(
                              (item) => item.key !== row.key,
                            ),
                          }))
                        }
                        aria-label={`Remove certification entry ${index + 1}`}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11.5px] font-bold text-[#98263d] hover:bg-[#fff1f3] disabled:opacity-60"
                      >
                        <Trash2 size={13} aria-hidden="true" />
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <FieldShell label="Certification Name" htmlFor={`pp-cert-name-${row.key}`}>
                      <input
                        id={`pp-cert-name-${row.key}`}
                        type="text"
                        maxLength={200}
                        value={row.certificationName}
                        disabled={!isEditing || isBusy}
                        onChange={(e) => {
                          const value = e.currentTarget.value;
                          setForm((prev) => ({
                            ...prev,
                            certifications: prev.certifications.map((item) =>
                              item.key === row.key
                                ? { ...item, certificationName: value }
                                : item,
                            ),
                          }));
                        }}
                        placeholder="FCPS (Cardiology)"
                        className={INPUT_CLASS}
                      />
                    </FieldShell>
                    <FieldShell label="Issuing Authority" htmlFor={`pp-cert-authority-${row.key}`}>
                      <input
                        id={`pp-cert-authority-${row.key}`}
                        type="text"
                        maxLength={200}
                        value={row.issuingAuthority}
                        disabled={!isEditing || isBusy}
                        onChange={(e) => {
                          const value = e.currentTarget.value;
                          setForm((prev) => ({
                            ...prev,
                            certifications: prev.certifications.map((item) =>
                              item.key === row.key
                                ? { ...item, issuingAuthority: value }
                                : item,
                            ),
                          }));
                        }}
                        placeholder="Bangladesh College of Physicians and Surgeons"
                        className={INPUT_CLASS}
                      />
                    </FieldShell>
                    <FieldShell label="Issue Year" htmlFor={`pp-cert-year-${row.key}`}>
                      <input
                        id={`pp-cert-year-${row.key}`}
                        type="text"
                        inputMode="numeric"
                        value={row.issueYear}
                        disabled={!isEditing || isBusy}
                        onChange={(e) => {
                          const value = e.currentTarget.value;
                          setForm((prev) => ({
                            ...prev,
                            certifications: prev.certifications.map((item) =>
                              item.key === row.key ? { ...item, issueYear: value } : item,
                            ),
                          }));
                        }}
                        placeholder="2016"
                        className={INPUT_CLASS}
                      />
                    </FieldShell>
                  </div>
                </div>
              ))}
            </div>
          )}
          {errors.certifications && (
            <p role="alert" className="mt-2 text-[11.5px] font-semibold text-[#98263d]">
              {errors.certifications}
            </p>
          )}
          {isEditing && (
            <button
              type="button"
              disabled={isBusy || form.certifications.length >= 25}
              onClick={addCertificationRow}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#d6e2f5] bg-white px-3.5 py-2 text-[12px] font-bold text-primary transition-colors hover:bg-[#eef4ff] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus size={14} aria-hidden="true" />
              Add Certification
            </button>
          )}
        </ProfileCard>

        {/* BMDC Registration */}
        <ProfileCard
          title="BMDC Registration"
          subtitle="Your registration number is published only after admin approval. Supporting documents stay private."
          icon={ShieldAlert}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <FieldShell
              label="BMDC Registration Number"
              htmlFor="pp-bmdc-reg"
              error={errors.bmdcRegistrationNumber}
              hint="3–60 characters; letters, numbers, spaces, hyphens, or slashes."
            >
              <input
                id="pp-bmdc-reg"
                type="text"
                maxLength={60}
                value={form.bmdcRegistrationNumber}
                disabled={!isEditing || isBusy}
                onChange={(e) =>
                  updateField("bmdcRegistrationNumber", e.currentTarget.value)
                }
                aria-invalid={Boolean(errors.bmdcRegistrationNumber)}
                placeholder="e.g. BMDC-12345"
                className={INPUT_CLASS}
              />
            </FieldShell>
            <FieldShell
              label="Supporting Document URL (Private)"
              htmlFor="pp-bmdc-doc"
              error={errors.supportingDocumentUrl}
              hint="HTTPS link only, max 500 characters. Visible only to you and admin reviewers."
            >
              <input
                id="pp-bmdc-doc"
                type="url"
                maxLength={500}
                value={form.supportingDocumentUrl}
                disabled={!isEditing || isBusy}
                onChange={(e) =>
                  updateField("supportingDocumentUrl", e.currentTarget.value)
                }
                aria-invalid={Boolean(errors.supportingDocumentUrl)}
                placeholder="https://…"
                autoComplete="off"
                className={INPUT_CLASS}
              />
            </FieldShell>
          </div>
        </ProfileCard>

        {/* Hospital Information */}
        <ProfileCard
          title="Hospital Information"
          subtitle="Optional affiliation details shown on your approved profile."
          icon={Building2}
        >
          <div className="grid gap-4 md:grid-cols-3">
            <FieldShell
              label="Hospital Name"
              htmlFor="pp-hospital-name"
              error={errors.hospitalName}
            >
              <input
                id="pp-hospital-name"
                type="text"
                maxLength={200}
                value={form.hospitalName}
                disabled={!isEditing || isBusy}
                onChange={(e) => updateField("hospitalName", e.currentTarget.value)}
                aria-invalid={Boolean(errors.hospitalName)}
                placeholder="CareSync Heart & Vascular Center"
                className={INPUT_CLASS}
              />
            </FieldShell>
            <FieldShell
              label="Hospital Address"
              htmlFor="pp-hospital-address"
              error={errors.hospitalAddress}
            >
              <input
                id="pp-hospital-address"
                type="text"
                maxLength={300}
                value={form.hospitalAddress}
                disabled={!isEditing || isBusy}
                onChange={(e) => updateField("hospitalAddress", e.currentTarget.value)}
                aria-invalid={Boolean(errors.hospitalAddress)}
                placeholder="Dhanmondi, Dhaka"
                className={INPUT_CLASS}
              />
            </FieldShell>
            <FieldShell
              label="Position"
              htmlFor="pp-hospital-position"
              error={errors.hospitalPosition}
            >
              <input
                id="pp-hospital-position"
                type="text"
                maxLength={150}
                value={form.hospitalPosition}
                disabled={!isEditing || isBusy}
                onChange={(e) => updateField("hospitalPosition", e.currentTarget.value)}
                aria-invalid={Boolean(errors.hospitalPosition)}
                placeholder="Consultant"
                className={INPUT_CLASS}
              />
            </FieldShell>
          </div>
        </ProfileCard>

        {/* Consultation Details */}
        <ProfileCard
          title="Consultation Details"
          subtitle="Display metadata only — the authoritative fee for booking and payment always comes from your published slots."
          icon={FileText}
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FieldShell
              label="Consultation Fee"
              htmlFor="pp-consultation-fee"
              error={errors.consultationFee}
              hint="Major currency units, up to 2 decimals (e.g. 80.00)."
            >
              <input
                id="pp-consultation-fee"
                type="text"
                inputMode="decimal"
                maxLength={12}
                value={form.consultationFee}
                disabled={!isEditing || isBusy}
                onChange={(e) => updateField("consultationFee", e.currentTarget.value)}
                aria-invalid={Boolean(errors.consultationFee)}
                placeholder="80"
                className={INPUT_CLASS}
              />
            </FieldShell>
            <FieldShell label="Currency" htmlFor="pp-consultation-currency">
              <select
                id="pp-consultation-currency"
                value={form.consultationCurrency}
                disabled={!isEditing || isBusy}
                onChange={(e) => {
                  const selected = e.currentTarget.value;
                  if (
                    (SUPPORTED_CURRENCIES as readonly string[]).includes(selected)
                  ) {
                    updateField("consultationCurrency", selected as SupportedCurrency);
                  }
                }}
                className={INPUT_CLASS}
              >
                {SUPPORTED_CURRENCIES.map((currency) => (
                  <option key={currency} value={currency}>
                    {currency}
                  </option>
                ))}
              </select>
            </FieldShell>
            <FieldShell
              label="Duration (minutes)"
              htmlFor="pp-consultation-duration"
              error={errors.consultationDuration}
              hint="Whole number between 5 and 240."
            >
              <input
                id="pp-consultation-duration"
                type="text"
                inputMode="numeric"
                value={form.consultationDuration}
                disabled={!isEditing || isBusy}
                onChange={(e) =>
                  updateField("consultationDuration", e.currentTarget.value)
                }
                aria-invalid={Boolean(errors.consultationDuration)}
                placeholder="30"
                className={INPUT_CLASS}
              />
            </FieldShell>
            <FieldShell
              label="Consultation Modes"
              error={errors.consultationModes}
            >
              <div className="flex flex-wrap gap-2 pt-0.5">
                {CONSULTATION_MODES.map((mode) => {
                  const selected = form.consultationModes.includes(mode);
                  return (
                    <button
                      key={mode}
                      type="button"
                      disabled={!isEditing || isBusy}
                      aria-pressed={selected}
                      onClick={() => toggleMode(mode)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-[12px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                        selected
                          ? "border-primary bg-[#eef4ff] text-primary"
                          : "border-[#d6e2f5] bg-white text-slate-ink hover:bg-[#f4f7fc]"
                      }`}
                    >
                      <CheckCircle2
                        size={13}
                        className={selected ? "text-primary" : "text-[#94a3b8]"}
                        aria-hidden="true"
                      />
                      {formatConsultationModeLabel(mode)}
                    </button>
                  );
                })}
              </div>
            </FieldShell>
          </div>
        </ProfileCard>

        {/* Actions */}
        <div className="flex flex-col gap-3 rounded-2xl border border-[#e3eaf6] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12px] font-medium text-slate-ink">
            {isEditing
              ? "Saving updates your draft immediately. Submit when your profile is complete."
              : status === "PENDING"
                ? "Your profile is pending admin verification. Editing will reset its status."
                : status === "APPROVED"
                  ? "Your profile is approved. Use Edit Profile to make changes before submitting again."
                  : "Save your draft and submit it for administrator verification when ready."}
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            {isEditing && (
              <>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleCancelEdit}
                  className="cursor-pointer rounded-xl border border-[#dce6f7] bg-white px-4 py-2.5 text-[12.5px] font-bold text-navy transition-colors hover:bg-[#f4f7fc] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isBusy}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-[12.5px] font-bold text-white shadow-sm transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving ? (
                    <>
                      <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                      Saving draft…
                    </>
                  ) : (
                    "Save Draft"
                  )}
                </button>
              </>
            )}
            {(!isEditing || status === "NOT_SUBMITTED" || status === "REJECTED") && (
              <button
                type="button"
                disabled={isBusy || status === "PENDING" || status === "APPROVED"}
                onClick={() => void handleSubmitForVerification()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-[12.5px] font-bold text-white shadow-sm transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                    Submitting…
                  </>
                ) : (
                  <>
                    <Send size={14} aria-hidden="true" />
                    Submit for Verification
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </form>

      {/* Confirmation before editing a submitted / approved profile */}
      {showEditConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pp-edit-confirm-title"
        >
          <div
            className="fixed inset-0 bg-[#091e5c]/50 backdrop-blur-[1px]"
            aria-hidden="true"
            onClick={() => {
              if (!isBusy) setShowEditConfirm(false);
            }}
          />
          <div className="relative z-10 w-full max-w-[480px] rounded-2xl border border-[#e3eaf6] bg-white p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <AlertTriangle size={20} aria-hidden="true" />
              </span>
              <div>
                <h3
                  id="pp-edit-confirm-title"
                  className="text-[16px] font-extrabold text-navy"
                >
                  Edit submitted professional profile?
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-slate-ink">
                  Saving changes to a{" "}
                  <strong className="font-bold text-navy">{statusMeta.label}</strong>{" "}
                  profile resets its verification status to{" "}
                  <strong className="font-bold text-amber-800">NOT_SUBMITTED</strong>{" "}
                  and clears the submitted snapshot and any rejection reason.
                </p>
                <p className="mt-2 text-[12.5px] leading-relaxed text-[#4f6185]">
                  Your previously approved public profile stays published until a
                  new submission is reviewed and approved. You will need to
                  resubmit after saving.
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setShowEditConfirm(false)}
                className="cursor-pointer rounded-xl border border-[#dce6f7] bg-white px-4 py-2 text-[12.5px] font-bold text-navy transition-colors hover:bg-[#f4f7fc] disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  setShowEditConfirm(false);
                  setErrors({});
                  setNotice(null);
                  setIsEditing(true);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-[12.5px] font-bold text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
              >
                Continue to Edit
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function StatusDate({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Send;
  label: string;
  value: string | null;
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-[#e8eef8] bg-[#f9fbff] px-3 py-2.5">
      <Icon size={15} className="shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-ink">
          {label}
        </p>
        <p className="text-[12.5px] font-bold text-navy">{value ?? "—"}</p>
      </div>
    </div>
  );
}

function ProfileCard({
  title,
  subtitle,
  icon: Icon,
  children,
}: {
  title: string;
  subtitle: string;
  icon: typeof Stethoscope;
  children: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-[#e3eaf6] bg-white p-5 sm:p-6">
      <div className="mb-4 flex items-start gap-3 border-b border-[#edf2fb] pb-4">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#edf3ff] text-primary">
          <Icon size={17} aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-[15px] font-extrabold text-navy">{title}</h3>
          <p className="mt-0.5 text-[12px] text-slate-ink">{subtitle}</p>
        </div>
      </div>
      {children}
    </div>
  );
}
