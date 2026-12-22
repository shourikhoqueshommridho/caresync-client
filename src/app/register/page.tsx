import type { Metadata } from "next";
import AuthShell from "@/components/auth/AuthShell";
import GuestOnlyRoute from "@/components/auth/GuestOnlyRoute";
import RegisterForm from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Create an Account | CareSync",
  description: "Create your CareSync patient account.",
};

export default function RegisterPage() {
  return (
    <GuestOnlyRoute>
      <AuthShell mode="register">
        <RegisterForm />
      </AuthShell>
    </GuestOnlyRoute>
  );
}
