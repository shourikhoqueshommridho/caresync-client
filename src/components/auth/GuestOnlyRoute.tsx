"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { getRoleHomeRoute } from "@/lib/auth";
import { useAuth } from "./AuthProvider";

/**
 * Redirects already-authenticated users away from guest auth pages (/login, /register)
 * to their authorized role dashboard. Renders children immediately while initializing
 * so guests never see a blocking spinner on public auth forms.
 */
export default function GuestOnlyRoute({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { user, isInitializing, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isInitializing) {
      return;
    }

    if (isAuthenticated && user) {
      router.replace(getRoleHomeRoute(user.role, user.operatorApprovalStatus));
    }
  }, [isAuthenticated, isInitializing, router, user]);

  if (!isInitializing && isAuthenticated && user) {
    return null;
  }

  return <>{children}</>;
}
