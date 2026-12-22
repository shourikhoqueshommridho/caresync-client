"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { getRoleHomeRoute } from "@/lib/auth";
import { routes } from "@/lib/routes";

export default function GoogleAuthCallbackPage() {
  const router = useRouter();
  const { refreshSession } = useAuth();
  const refreshPromiseRef = useRef<ReturnType<typeof refreshSession> | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    // Share one in-flight refresh promise across React 19 Strict Mode remounts
    // so the second mount still awaits completion and redirects instead of
    // aborting silently on the first mount's cleanup.
    if (!refreshPromiseRef.current) {
      refreshPromiseRef.current = refreshSession();
    }
    const pendingRefresh = refreshPromiseRef.current;

    void pendingRefresh.then(
      (session) => {
        if (cancelled) {
          return;
        }

        if (!session?.user) {
          setErrorMessage(
            "We could not complete Google sign-in. Please try again or use your email and password.",
          );
          return;
        }

        const destination = getRoleHomeRoute(
          session.user.role,
          session.user.operatorApprovalStatus,
        );
        router.replace(destination);
        router.refresh();
      },
      () => {
        if (cancelled) {
          return;
        }

        setErrorMessage(
          "We could not verify your Google session right now. Please try again or use your email and password.",
        );
      },
    );

    return () => {
      cancelled = true;
    };
  }, [refreshSession, router, retryCount]);

  function handleRetry() {
    refreshPromiseRef.current = null;
    setErrorMessage(null);
    setRetryCount((count) => count + 1);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4f8ff] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#dce6f7] bg-white p-8 text-center shadow-[0_20px_50px_-28px_rgba(9,30,92,0.35)]">
        {errorMessage ? (
          <>
            <h1 className="text-[22px] font-extrabold text-navy">
              Google Sign-In Failed
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-slate-ink">
              {errorMessage}
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:justify-center">
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex cursor-pointer items-center justify-center rounded-full bg-primary px-5 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-blue-800"
              >
                Retry
              </button>
              <Link
                href={routes.login}
                className="inline-flex items-center justify-center rounded-full border border-[#cbd9ff] bg-white px-5 py-2.5 text-[13px] font-bold text-navy transition-colors hover:bg-[#f0f5ff]"
              >
                Back to Log In
              </Link>
              <Link
                href={routes.register}
                className="inline-flex items-center justify-center rounded-full border border-[#cbd9ff] bg-white px-5 py-2.5 text-[13px] font-bold text-navy transition-colors hover:bg-[#f0f5ff]"
              >
                Create Account
              </Link>
            </div>
          </>
        ) : (
          <>
            <span
              className="mx-auto block size-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary"
              aria-hidden="true"
            />
            <h1 className="mt-5 text-[20px] font-extrabold text-navy">
              Completing Google Sign-In
            </h1>
            <p className="mt-1.5 text-[14px] text-slate-ink">
              Verifying your CareSync session and redirecting to your dashboard…
            </p>
          </>
        )}
      </div>
    </main>
  );
}
