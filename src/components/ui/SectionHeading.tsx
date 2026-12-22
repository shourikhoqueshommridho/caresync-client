import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { routes } from "@/lib/routes";

export function SectionHeading({
  icon,
  title,
  id,
}: {
  icon: ReactNode;
  title: string;
  id?: string;
}) {
  return (
    <h2 id={id} className="flex items-center gap-2 text-[15px] font-extrabold tracking-tight text-navy">
      <span aria-hidden="true">{icon}</span>
      {title}
    </h2>
  );
}

export function ViewAllLink({ href = routes.specialistSearch }: { href?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-primary transition-colors hover:text-blue-800"
    >
      View All
      <ArrowRight size={13} strokeWidth={2.4} aria-hidden="true" />
    </Link>
  );
}
