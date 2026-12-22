import { notFound } from "next/navigation";
import RouteNotice from "@/components/RouteNotice";
import { departments } from "@/components/data";

type DepartmentPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return departments.map(({ slug }) => ({ slug }));
}

export default async function DepartmentPage({ params }: DepartmentPageProps) {
  const { slug } = await params;
  const department = departments.find((item) => item.slug === slug);

  if (!department) notFound();

  return (
    <RouteNotice
      eyebrow="Department directory"
      title={`${department.name} specialists`}
      message={`The ${department.name.toLowerCase()} directory is not connected in this demo, so no specialist results are shown.`}
    />
  );
}
