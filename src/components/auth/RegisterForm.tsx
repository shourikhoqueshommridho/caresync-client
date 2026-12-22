"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, RefreshCw, Stethoscope, UserRound, UserRoundPlus } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import {
  buildGoogleAuthStartUrl,
  getGoogleAuthErrorMessage,
  getRoleHomeRoute,
} from "@/lib/auth";
import {
  fetchPublicDepartmentsRequest,
  type PublicDepartment,
} from "@/lib/doctor-directory";
import { routes } from "@/lib/routes";
import { useAuth } from "./AuthProvider";
import {
  AuthFeedbackBanner,
  AuthPasswordField,
  EmailField,
  NameField,
  SocialAuthOptions,
  type AuthFeedback,
} from "./AuthFormParts";

type PublicAccountRole = "PATIENT" | "OPERATOR";

type RegisterErrors = {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  departmentId?: string;
  terms?: string;
};

type RegisterApiResponse = {
  success: boolean;
  message?: string;
  data?: {
    user?: {
      role?: string;
      operatorApprovalStatus?: string;
    };
  };
};

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const uppercasePattern = /[A-Z]/;
const lowercasePattern = /[a-z]/;
const subscribeToUrl = () => () => {};

function getGoogleErrorParam(): string | null {
  return new URLSearchParams(window.location.search).get("googleError");
}

function getServerGoogleErrorParam(): string | null {
  return null;
}

const accountTypeOptions: readonly {
  role: PublicAccountRole;
  label: string;
  description: string;
  icon: typeof UserRound;
}[] = [
  {
    role: "PATIENT",
    label: "Patient",
    description: "Book care & manage visits",
    icon: UserRound,
  },
  {
    role: "OPERATOR",
    label: "Operator",
    description: "Manage slots & consultations",
    icon: Stethoscope,
  },
];

export default function RegisterForm() {
  const router = useRouter();
  const { login } = useAuth();
  const [role, setRole] = useState<PublicAccountRole>("PATIENT");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [departments, setDepartments] = useState<PublicDepartment[]>([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(false);
  const [departmentsError, setDepartmentsError] = useState<string | null>(null);
  const [departmentsRetryCount, setDepartmentsRetryCount] = useState(0);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [feedback, setFeedback] = useState<AuthFeedback | null>(null);
  const [dismissedGoogleError, setDismissedGoogleError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleRedirecting, setIsGoogleRedirecting] = useState(false);
  const formRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    if (role !== "OPERATOR") {
      return;
    }

    const controller = new AbortController();

    async function loadDepartments() {
      try {
        const result = await fetchPublicDepartmentsRequest(controller.signal);
        if (controller.signal.aborted) {
          return;
        }

        if (!result.ok) {
          setDepartmentsError(result.message);
          setDepartmentsLoading(false);
          return;
        }

        setDepartments(result.data.departments);
        setDepartmentsError(null);
        setDepartmentsLoading(false);
      } catch (error) {
        if (
          controller.signal.aborted ||
          (error instanceof DOMException && error.name === "AbortError")
        ) {
          return;
        }
        setDepartmentsError("Could not load departments from the CareSync server.");
        setDepartmentsLoading(false);
      }
    }

    void loadDepartments();
    return () => controller.abort();
  }, [role, departmentsRetryCount]);

  function handleRetryDepartments() {
    setDepartmentsLoading(true);
    setDepartmentsError(null);
    setDepartmentsRetryCount((count) => count + 1);
  }

  const googleErrorMessage = getGoogleAuthErrorMessage(
    useSyncExternalStore(
      subscribeToUrl,
      getGoogleErrorParam,
      getServerGoogleErrorParam,
    ),
  );
  const displayedFeedback: AuthFeedback | null =
    feedback ??
    (!dismissedGoogleError && googleErrorMessage
      ? { kind: "error", message: googleErrorMessage }
      : null);

  function handleGoogleRegister() {
    if (isSubmitting || isGoogleRedirecting) {
      return;
    }

    const trimmedDepartmentId = departmentId.trim();
    if (role === "OPERATOR" && !trimmedDepartmentId) {
      setErrors((current) => ({
        ...current,
        departmentId: "Select your medical department.",
      }));
      setDismissedGoogleError(true);
      setFeedback({
        kind: "error",
        message: "Please select your medical department before continuing with Google.",
      });
      window.requestAnimationFrame(() => {
        formRef.current
          ?.querySelector<HTMLSelectElement>("#register-department")
          ?.focus();
      });
      return;
    }

    setIsGoogleRedirecting(true);
    setDismissedGoogleError(true);
    setFeedback(null);
    window.location.assign(
      buildGoogleAuthStartUrl({
        mode: "register",
        role,
        departmentId: role === "OPERATOR" ? trimmedDepartmentId : undefined,
      }),
    );
  }

  function clearFieldError(field: keyof RegisterErrors) {
    setErrors((current) => ({ ...current, [field]: undefined }));
    setDismissedGoogleError(true);
    setFeedback(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const normalizedName = fullName.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const nextErrors: RegisterErrors = {};

    if (!normalizedName) {
      nextErrors.fullName = "Enter your full name.";
    } else if (normalizedName.length < 2) {
      nextErrors.fullName = "Your name must be at least 2 characters long.";
    }

    if (!normalizedEmail) {
      nextErrors.email = "Enter your email address.";
    } else if (!emailPattern.test(normalizedEmail)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (!password) {
      nextErrors.password = "Create a password.";
    } else if (password.length < 6) {
      nextErrors.password = "Password must be at least 6 characters long.";
    } else if (!uppercasePattern.test(password) || !lowercasePattern.test(password)) {
      nextErrors.password = "Include at least one uppercase and one lowercase letter.";
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = "Confirm your password.";
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword = "Your passwords do not match.";
    }

    if (role === "OPERATOR" && !departmentId.trim()) {
      nextErrors.departmentId = "Select your medical department.";
    }

    if (!acceptedTerms) {
      nextErrors.terms = "Please agree to the Terms of Service and Privacy Policy.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFeedback({ kind: "error", message: "Please review the highlighted fields." });
      window.requestAnimationFrame(() => {
        formRef.current
          ?.querySelector<HTMLInputElement | HTMLSelectElement>("[aria-invalid='true']")
          ?.focus();
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const payload: {
        name: string;
        email: string;
        password: string;
        role: PublicAccountRole;
        departmentId?: string;
      } = {
        name: normalizedName,
        email: normalizedEmail,
        password,
        role,
      };
      if (role === "OPERATOR") {
        payload.departmentId = departmentId.trim();
      }

      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const contentType = response.headers.get("content-type") ?? "";
      const data: RegisterApiResponse | null = contentType.includes("application/json")
        ? ((await response.json()) as RegisterApiResponse)
        : null;

      if (!response.ok) {
        setFeedback({
          kind: "error",
          message:
            data?.message ??
            (response.status === 409
              ? "An account with this email already exists."
              : response.status === 403
                ? "This account type is not permitted for public registration."
                : "Unable to create your account right now. Please try again."),
        });
        return;
      }

      const registeredRole = data?.data?.user?.role;
      const approvalStatus = data?.data?.user?.operatorApprovalStatus;

      // Establish a real authenticated session via POST /api/auth/login before redirecting.
      const loginResult = await login({
        email: normalizedEmail,
        password,
      });

      setFullName("");
      setEmail("");
      setPassword("");
      setConfirmPassword("");
      setDepartmentId("");
      setAcceptedTerms(false);

      if (loginResult.ok) {
        const destination = getRoleHomeRoute(
          loginResult.data.user.role,
          loginResult.data.user.operatorApprovalStatus,
        );
        router.push(destination);
        router.refresh();
        return;
      }

      if (registeredRole === "OPERATOR" || approvalStatus === "PENDING") {
        setFeedback({
          kind: "notice",
          message:
            data?.message ??
            "Operator account created. Your account is pending admin verification. Please sign in to check your status.",
        });
      } else {
        setFeedback({
          kind: "success",
          message:
            data?.message ??
            "Patient account created successfully. You can now log in.",
        });
      }
    } catch {
      setFeedback({
        kind: "error",
        message:
          "Could not reach the CareSync server. Please check that the backend is running and try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <div className="text-center">
        <span className="mx-auto flex size-[58px] items-center justify-center sm:size-[62px]">
          <span className="rounded-full bg-white/40 p-1.5">
            <span className="flex size-[48px] items-center justify-center rounded-full bg-white/75 shadow-[0_10px_24px_-16px_rgba(10,92,245,0.5)] sm:size-[52px]">
              <svg viewBox="0 0 48 48" className="size-10 sm:size-11" aria-hidden="true">
                <defs>
                  <linearGradient id="register-heart" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#1688ff" />
                    <stop offset="1" stopColor="#0753ed" />
                  </linearGradient>
                </defs>
                <path d="M24 43S4 31.5 4 17.8C4 11.8 8.6 7 14.3 7c3.9 0 7.2 2 9.7 5.2C26.5 9 29.8 7 33.7 7 39.4 7 44 11.8 44 17.8 44 31.5 24 43 24 43Z" fill="url(#register-heart)" />
                <path d="M8.5 23.5h7l3-6 4.5 12 3.5-8 2.5 2h8" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </span>
        </span>
        <h2 className="mt-1.5 text-[26px] font-extrabold leading-tight tracking-[-0.035em] text-navy sm:text-[32px]">
          Create Your Account
        </h2>
        <p className="mt-1 text-[14px] font-medium text-slate-ink sm:text-[17px]">
          Join CareSync and take control of your health
        </p>
      </div>

      <form ref={formRef} noValidate onSubmit={handleSubmit} className="mt-5 space-y-3.5 sm:mt-6 sm:space-y-4">
        <fieldset className="space-y-1.5">
          <legend className="block text-[14px] font-bold tracking-tight text-navy sm:text-[15px]">
            Account Type <span aria-hidden="true" className="text-[#d33b59]">*</span>
          </legend>
          <div className="grid grid-cols-2 gap-2.5">
            {accountTypeOptions.map(({ role: optionRole, label, description, icon: Icon }) => {
              const selected = role === optionRole;
              return (
                <button
                  key={optionRole}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setRole(optionRole);
                    if (optionRole === "OPERATOR" && departments.length === 0) {
                      setDepartmentsLoading(true);
                      setDepartmentsError(null);
                    }
                    if (optionRole === "PATIENT") {
                      setErrors((current) => ({ ...current, departmentId: undefined }));
                    }
                    setFeedback(null);
                  }}
                  className={`flex cursor-pointer flex-col items-start rounded-[16px] border px-3.5 py-2.5 text-left transition ${
                    selected
                      ? "border-primary bg-[#eef5ff] text-navy shadow-[0_8px_18px_-14px_rgba(10,92,245,0.65)] ring-2 ring-primary/15"
                      : "border-[#cbd9ff] bg-white/60 text-slate-ink hover:border-[#91b1ff] hover:bg-white/90"
                  }`}
                >
                  <span className="flex items-center gap-2 text-[13px] font-bold sm:text-[14px]">
                    <Icon
                      size={17}
                      strokeWidth={2.2}
                      className={selected ? "text-primary" : "text-[#52669f]"}
                      aria-hidden="true"
                    />
                    {label}
                  </span>
                  <span className="mt-0.5 text-[11px] font-medium text-slate-ink/85">
                    {description}
                  </span>
                </button>
              );
            })}
          </div>
          {role === "OPERATOR" && (
            <p className="text-[11px] font-semibold leading-relaxed text-[#173d91]">
              Operator accounts start with pending status and require admin verification before accessing operator tools.
            </p>
          )}
        </fieldset>

        {role === "OPERATOR" && (
          <div className="space-y-1.5">
            <label
              htmlFor="register-department"
              className="block text-[14px] font-bold tracking-tight text-navy sm:text-[15px]"
            >
              Medical Department <span aria-hidden="true" className="text-[#d33b59]">*</span>
            </label>
            <div className="relative flex min-h-[50px] items-center rounded-[16px] border border-[#cbd9ff] bg-white/80 px-3.5 transition focus-within:border-primary focus-within:bg-white focus-within:ring-2 focus-within:ring-primary/15 sm:min-h-[54px]">
              <Building2 size={18} className="mr-2.5 shrink-0 text-[#52669f]" aria-hidden="true" />
              <select
                id="register-department"
                name="departmentId"
                value={departmentId}
                disabled={departmentsLoading || Boolean(departmentsError) || departments.length === 0}
                aria-invalid={Boolean(errors.departmentId)}
                aria-describedby={errors.departmentId ? "register-department-error" : undefined}
                onChange={(event) => {
                  setDepartmentId(event.currentTarget.value);
                  clearFieldError("departmentId");
                }}
                className="w-full cursor-pointer bg-transparent text-[14px] font-medium text-navy outline-none disabled:cursor-not-allowed disabled:opacity-65 sm:text-[15px]"
              >
                <option value="">
                  {departmentsLoading
                    ? "Loading departments…"
                    : departmentsError
                      ? "Unable to load departments"
                      : departments.length === 0
                        ? "No active departments available"
                        : "Select your medical department"}
                </option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>
            {departmentsError && (
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#ae2743]">
                <span>{departmentsError}</span>
                <button
                  type="button"
                  onClick={handleRetryDepartments}
                  className="inline-flex cursor-pointer items-center gap-1 underline underline-offset-2 hover:text-[#7c1d30]"
                >
                  <RefreshCw size={11} aria-hidden="true" />
                  Retry
                </button>
              </div>
            )}
            {errors.departmentId && (
              <p
                id="register-department-error"
                className="text-xs font-semibold text-[#ae2743]"
                aria-live="polite"
              >
                {errors.departmentId}
              </p>
            )}
          </div>
        )}

        <NameField
          id="register-name"
          name="fullName"
          label="Full Name"
          placeholder="Enter your full name"
          value={fullName}
          autoComplete="name"
          error={errors.fullName}
          onChange={(value) => {
            setFullName(value);
            clearFieldError("fullName");
          }}
        />

        <EmailField
          id="register-email"
          name="email"
          label="Email Address"
          placeholder="Enter your email address"
          value={email}
          autoComplete="email"
          error={errors.email}
          onChange={(value) => {
            setEmail(value);
            clearFieldError("email");
          }}
        />

        <AuthPasswordField
          id="register-password"
          name="password"
          label="Password"
          placeholder="Min 6 chars, upper & lowercase"
          value={password}
          autoComplete="new-password"
          error={errors.password}
          onChange={(value) => {
            setPassword(value);
            clearFieldError("password");
          }}
        />

        <AuthPasswordField
          id="register-confirm-password"
          name="confirmPassword"
          label="Confirm Password"
          placeholder="Confirm your password"
          value={confirmPassword}
          autoComplete="new-password"
          error={errors.confirmPassword}
          onChange={(value) => {
            setConfirmPassword(value);
            clearFieldError("confirmPassword");
          }}
        />

        <div className="space-y-1.5 pt-0.5">
          <div className="flex items-start gap-2.5">
            <input
              id="register-terms"
              name="terms"
              type="checkbox"
              checked={acceptedTerms}
              onChange={(event) => {
                setAcceptedTerms(event.currentTarget.checked);
                clearFieldError("terms");
              }}
              aria-invalid={Boolean(errors.terms)}
              aria-describedby={errors.terms ? "register-terms-error" : undefined}
              className="mt-0.5 size-[19px] shrink-0 cursor-pointer rounded-md border-[#9db4ec] accent-primary focus-visible:outline"
            />
            <label htmlFor="register-terms" className="cursor-pointer text-[12px] font-semibold leading-relaxed text-navy sm:text-[13px]">
              I agree to the{" "}
              <Link href={routes.terms} className="cursor-pointer font-bold text-primary hover:text-blue-800 focus-visible:outline">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link href={routes.privacy} className="cursor-pointer font-bold text-primary hover:text-blue-800 focus-visible:outline">
                Privacy Policy
              </Link>
            </label>
          </div>
          {errors.terms && (
            <p id="register-terms-error" className="text-xs font-semibold text-[#ae2743]" aria-live="polite">
              {errors.terms}
            </p>
          )}
        </div>

        <AuthFeedbackBanner feedback={displayedFeedback} />

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[16px] bg-gradient-to-r from-[#0868ff] to-[#058af7] px-5 text-[16px] font-bold text-white shadow-[0_9px_20px_-9px_rgba(0,104,255,0.75)] transition duration-200 hover:brightness-105 hover:shadow-[0_12px_24px_-9px_rgba(0,104,255,0.7)] focus-visible:outline disabled:cursor-wait disabled:opacity-75 sm:min-h-[58px] sm:text-[18px]"
        >
          {isSubmitting ? (
            <>
              <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
              Creating account…
            </>
          ) : (
            <>
              <UserRoundPlus size={21} strokeWidth={2.2} aria-hidden="true" />
              Sign Up as {role === "OPERATOR" ? "Operator" : "Patient"}
            </>
          )}
        </button>
      </form>

      <div className="mt-4 sm:mt-5">
        <SocialAuthOptions
          onGoogleClick={handleGoogleRegister}
          googleDisabled={isSubmitting || isGoogleRedirecting}
          googleLabel={isGoogleRedirecting ? "Redirecting…" : "Continue with Google"}
          onUnavailable={(provider) =>
            setFeedback({ kind: "notice", message: `${provider} sign up is not connected yet.` })
          }
        />
      </div>

      <p className="mt-4 text-center text-[12px] font-medium text-navy sm:mt-5 sm:text-[13px]">
        Already have an account?{" "}
        <Link href={routes.login} className="cursor-pointer font-bold text-primary transition-colors hover:text-blue-800 focus-visible:outline">
          Log In
        </Link>
      </p>
    </>
  );
}
