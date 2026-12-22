"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { getRoleHomeRoute, type UserRole } from "@/lib/auth";
import { routes } from "@/lib/routes";
import { useAuth } from "./AuthProvider";

type ProtectedRouteProps = {
  allowedRoles: readonly UserRole[];
  requireApprovedOperator?: boolean;
  children: ReactNode;
};

export default function ProtectedRoute({
  allowedRoles,
  requireApprovedOperator = false,
  children,
}: ProtectedRouteProps) {
  const router = useRouter();
  const { user, isInitializing, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isInitializing) {
      return;
    }

    if (!isAuthenticated || !user) {
      router.replace(routes.login);
      return;
    }

    if (!allowedRoles.includes(user.role)) {
      router.replace(getRoleHomeRoute(user.role, user.operatorApprovalStatus));
      return;
    }

    if (
      requireApprovedOperator &&
      user.role === "OPERATOR" &&
      user.operatorApprovalStatus !== "APPROVED"
    ) {
      router.replace(routes.operatorPending);
    }
  }, [
    allowedRoles,
    isAuthenticated,
    isInitializing,
    requireApprovedOperator,
    router,
    user,
  ]);

  if (isInitializing) {
    return (
      <main
        aria-busy="true"
        className="mx-auto flex min-h-[60vh] max-w-[960px] flex-col items-center justify-center px-4 text-center"
      >
        <span
          className="size-8 animate-spin rounded-full border-4 border-[#dce6f7] border-t-primary"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm font-semibold text-slate-ink">
          Checking your session…
        </p>
      </main>
    );
  }

  if (!isAuthenticated || !user || !allowedRoles.includes(user.role)) {
    return null;
  }

  if (
    requireApprovedOperator &&
    user.role === "OPERATOR" &&
    user.operatorApprovalStatus !== "APPROVED"
  ) {
    return null;
  }

  return <>{children}</>;
}
