import { redirect } from "next/navigation";

export default function LegacyOperatorPendingRedirect() {
  redirect("/operator/dashboard");
}
