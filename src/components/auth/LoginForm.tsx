"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";
import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import {
  buildGoogleAuthStartUrl,
  getGoogleAuthErrorMessage,
  getRoleHomeRoute,
  resolveSafeNextPath,
} from "@/lib/auth";
import { routes } from "@/lib/routes";
import { useAuth } from "./AuthProvider";
import {
  AuthFeedbackBanner,
  AuthPasswordField,
  EmailField,
  SocialAuthOptions,
  type AuthFeedback,
} from "./AuthFormParts";

type LoginErrors = {
  email?: string;
  password?: string;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const subscribeToUrl = () => () => {};

function getGoogleErrorParam(): string | null {
  return new URLSearchParams(window.location.search).get("googleError");
}

function getServerGoogleErrorParam(): string | null {
  return null;
}

export default function LoginForm() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [feedback, setFeedback] = useState<AuthFeedback | null>(null);
  const [dismissedGoogleError, setDismissedGoogleError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleRedirecting, setIsGoogleRedirecting] = useState(false);
  const formRef = useRef<HTMLFormElement | null>(null);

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

  function handleGoogleLogin() {
    if (isSubmitting || isGoogleRedirecting) {
      return;
    }
    setIsGoogleRedirecting(true);
    setDismissedGoogleError(true);
    setFeedback(null);
    window.location.assign(buildGoogleAuthStartUrl({ mode: "login" }));
  }

  function clearFieldError(field: keyof LoginErrors) {
    setErrors((current) => ({ ...current, [field]: undefined }));
    setDismissedGoogleError(true);
    setFeedback(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const nextErrors: LoginErrors = {};
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      nextErrors.email = "Enter your email address.";
    } else if (!emailPattern.test(normalizedEmail)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (!password) {
      nextErrors.password = "Enter your password.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFeedback({ kind: "error", message: "Please review the highlighted fields." });
      window.requestAnimationFrame(() => {
        formRef.current?.querySelector<HTMLInputElement>("[aria-invalid='true']")?.focus();
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const result = await login({
        email: normalizedEmail,
        password,
      });

      if (!result.ok) {
        setFeedback({
          kind: "error",
          message: result.message,
        });
        return;
      }

      const { user } = result.data;
      setPassword("");

      if (user.role === "OPERATOR" && user.operatorApprovalStatus === "PENDING") {
        setFeedback({
          kind: "notice",
          message: `Signed in as ${user.name}. Your operator account is pending admin verification.`,
        });
      } else if (user.role === "OPERATOR" && user.operatorApprovalStatus === "REJECTED") {
        setFeedback({
          kind: "notice",
          message: `Signed in as ${user.name}. Your operator account was not approved by an admin.`,
        });
      } else {
        setFeedback({
          kind: "success",
          message: `Signed in successfully as ${user.name} (${user.role}).`,
        });
      }

      const nextParam = resolveSafeNextPath(
        new URLSearchParams(window.location.search).get("next"),
      );
      const destination =
        nextParam ?? getRoleHomeRoute(user.role, user.operatorApprovalStatus);
      router.push(destination);
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <div className="text-center">
        <span className="mx-auto flex size-[60px] items-center justify-center sm:size-[66px]">
          <span className="rounded-full bg-white/40 p-1.5">
            <span className="flex size-[50px] items-center justify-center rounded-full bg-white/75 shadow-[0_10px_24px_-16px_rgba(10,92,245,0.5)] sm:size-[56px]">
              <svg viewBox="0 0 48 48" className="size-11 sm:size-12" aria-hidden="true">
                <defs>
                  <linearGradient id="login-heart" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#1688ff" />
                    <stop offset="1" stopColor="#0753ed" />
                  </linearGradient>
                </defs>
                <path d="M24 43S4 31.5 4 17.8C4 11.8 8.6 7 14.3 7c3.9 0 7.2 2 9.7 5.2C26.5 9 29.8 7 33.7 7 39.4 7 44 11.8 44 17.8 44 31.5 24 43 24 43Z" fill="url(#login-heart)" />
                <path d="M8.5 23.5h7l3-6 4.5 12 3.5-8 2.5 2h8" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </span>
        </span>
        <h2 className="mt-2 text-[28px] font-extrabold leading-tight tracking-[-0.035em] text-navy sm:text-[34px]">
          Welcome Back!
        </h2>
        <p className="mt-1 text-[15px] font-medium text-slate-ink sm:text-[18px]">
          Sign in to your CareSync account
        </p>
      </div>

      <form ref={formRef} noValidate onSubmit={handleSubmit} className="mt-6 space-y-4 sm:mt-7 sm:space-y-5">
        <EmailField
          id="login-email"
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
          id="login-password"
          name="password"
          label="Password"
          placeholder="Enter your password"
          value={password}
          autoComplete="current-password"
          error={errors.password}
          onChange={(value) => {
            setPassword(value);
            clearFieldError("password");
          }}
        />

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-0.5">
          <label className="inline-flex cursor-pointer items-center gap-2.5 text-[13px] font-semibold text-navy sm:text-[14px]">
            <input
              type="checkbox"
              name="rememberMe"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.currentTarget.checked)}
              className="size-[19px] cursor-pointer rounded-md border-[#9db4ec] accent-primary focus-visible:outline"
            />
            Remember me
          </label>
          <button
            type="button"
            onClick={() =>
              setFeedback({
                kind: "notice",
                message: "Password recovery is not connected yet, so no reset email was sent.",
              })
            }
            className="cursor-pointer rounded-sm text-[13px] font-bold text-primary transition-colors hover:text-blue-800 focus-visible:outline sm:text-[14px]"
          >
            Forgot Password?
          </button>
        </div>

        <AuthFeedbackBanner feedback={displayedFeedback} />

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[16px] bg-gradient-to-r from-[#0868ff] to-[#058af7] px-5 text-[17px] font-bold text-white shadow-[0_9px_20px_-9px_rgba(0,104,255,0.75)] transition duration-200 hover:brightness-105 hover:shadow-[0_12px_24px_-9px_rgba(0,104,255,0.7)] focus-visible:outline disabled:cursor-wait disabled:opacity-75 sm:min-h-[60px] sm:text-[18px]"
        >
          {isSubmitting ? (
            <>
              <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
              Signing in…
            </>
          ) : (
            <>
              <LogIn size={21} strokeWidth={2.2} aria-hidden="true" />
              Log In
            </>
          )}
        </button>
      </form>

      <div className="mt-5 sm:mt-6">
        <SocialAuthOptions
          onGoogleClick={handleGoogleLogin}
          googleDisabled={isSubmitting || isGoogleRedirecting}
          googleLabel={isGoogleRedirecting ? "Redirecting…" : "Continue with Google"}
          onUnavailable={(provider) =>
            setFeedback({
              kind: "notice",
              message: `${provider} sign in is not connected yet.`,
            })
          }
        />
      </div>

      <p className="mt-5 text-center text-[13px] font-medium text-navy sm:mt-6 sm:text-[14px]">
        New to CareSync?{" "}
        <Link href={routes.register} className="cursor-pointer font-bold text-primary transition-colors hover:text-blue-800 focus-visible:outline">
          Create an Account
        </Link>
      </p>
    </>
  );
}
