import type { Metadata } from "next";
import AuthShell from "@/components/auth/AuthShell";
import GuestOnlyRoute from "@/components/auth/GuestOnlyRoute";
import LoginForm from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Sign In | CareSync",
  description: "Sign in to your CareSync account.",
};

export default function LoginPage() {
  return (
    <GuestOnlyRoute>
      <AuthShell mode="login">
        <LoginForm />
      </AuthShell>
    </GuestOnlyRoute>
  );
}
