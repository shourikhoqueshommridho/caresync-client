import type { Metadata } from "next";
import { Suspense } from "react";
import DirectoryNavbar from "./DirectoryNavbar";
import FindSpecialistsClient from "./FindSpecialistsClient";

export const metadata: Metadata = {
  title: "Find Specialists | CareSync",
  description:
    "Search and filter verified CareSync specialists by name, department, condition, location, and consultation fee.",
};

function DirectoryLoadingFallback() {
  return (
    <main className="min-h-screen bg-white text-navy">
      <DirectoryNavbar />
      <div className="mx-auto max-w-[920px] px-4 py-12 text-center text-[13px] font-semibold text-slate-ink">
        Loading specialist directory…
      </div>
    </main>
  );
}

export default function FindSpecialistsPage() {
  return (
    <Suspense fallback={<DirectoryLoadingFallback />}>
      <FindSpecialistsClient />
    </Suspense>
  );
}
