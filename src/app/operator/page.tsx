import { redirect } from "next/navigation";

export default function LegacyOperatorRedirect() {
  redirect("/operator/dashboard");
}
