import Link from "next/link";
import { LayoutGrid } from "lucide-react";
import { departments } from "./data";
import { SectionHeading, ViewAllLink } from "./ui/SectionHeading";
import { departmentRoute, routes } from "@/lib/routes";

export default function Departments() {
  return (
    <section id="departments" aria-labelledby="departments-heading" className="card-surface scroll-mt-4 rounded-2xl p-3">
      <div className="mb-2 flex items-center justify-between gap-3">
        <SectionHeading
          id="departments-heading"
          icon={<LayoutGrid size={17} className="text-primary" />}
          title="Browse by Department"
        />
        <ViewAllLink href={routes.departments} />
      </div>

      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {departments.map(({ name, slug, icon: Icon, background, color }) => (
          <li key={name}>
            <Link
              href={departmentRoute(slug)}
              aria-label={`Browse ${name} specialists`}
              className="flex aspect-[0.88] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl px-1 text-center transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              style={{ backgroundColor: background }}
            >
              <Icon size={38} strokeWidth={1.7} style={{ color }} aria-hidden="true" />
              <span className="text-[11px] font-extrabold leading-tight text-navy">{name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
