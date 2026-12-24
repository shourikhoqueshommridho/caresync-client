import { Suspense } from "react";
import { notFound } from "next/navigation";
import { departments } from "@/components/data";
import DepartmentDirectoryClient from "./DepartmentDirectoryClient";

type DepartmentPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return departments.map(({ slug }) => ({ slug }));
}

function DepartmentLoadingFallback() {
  return (
    <div
      className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="rounded-2xl border border-[#e9eef8] bg-white p-8">
        <div className="h-3 w-32 animate-pulse rounded bg-[#e2e8f0]" />
        <div className="mt-4 h-7 w-64 animate-pulse rounded bg-[#e2e8f0]" />
        <div className="mt-3 h-4 w-full max-w-lg animate-pulse rounded bg-[#eef1f9]" />
      </div>
    </div>
  );
}

async function DepartmentContent({ params }: DepartmentPageProps) {
  const { slug } = await params;
  const normalizedSlug = slug.trim().toLowerCase();

  if (!normalizedSlug) notFound();

  return <DepartmentDirectoryClient slug={normalizedSlug} />;
}

export default function DepartmentPage({ params }: DepartmentPageProps) {
  return (
    <Suspense fallback={<DepartmentLoadingFallback />}>
      <DepartmentContent params={params} />
    </Suspense>
  );
}
