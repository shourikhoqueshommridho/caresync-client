import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { FacebookLogo, LinkedinLogo, LogoMark, XLogo, YoutubeLogo } from "./Icons";
import { routes } from "@/lib/routes";

const quickLinks = [
  { label: "Home", href: routes.home },
  { label: "Find Specialists", href: routes.specialistSearch },
  { label: "Clinics & Departments", href: routes.departments },
  { label: "About Us", href: routes.about },
  { label: "Contact Us", href: routes.contact },
  { label: "Privacy Policy", href: routes.privacy },
  { label: "Terms of Service", href: routes.terms },
];

const socials = [
  { label: "X", Icon: XLogo },
  { label: "Facebook", Icon: FacebookLogo },
  { label: "YouTube", Icon: YoutubeLogo },
  { label: "LinkedIn", Icon: LinkedinLogo },
];

export default function Footer() {
  return (
    <footer className="bg-footer text-white">
      <div className="mx-auto flex max-w-[1640px] flex-col gap-6 px-5 py-7 sm:px-8 lg:flex-row lg:items-center lg:gap-5 lg:px-12">
        <div className="flex shrink-0 items-center gap-2.5">
          <LogoMark size={44} />
          <span className="flex flex-col">
            <span className="text-[20px] font-extrabold leading-none tracking-tight">CareSync</span>
            <span className="mt-1 text-[10px] font-semibold text-white/85">Better Care. Brighter Life.</span>
          </span>
        </div>

        <span className="hidden h-12 w-px bg-white/20 lg:block" />

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-semibold text-white/90 lg:gap-x-5"
        >
          <span className="font-extrabold text-white">Quick Links:</span>
          {quickLinks.map(({ label, href }) => (
            <Link key={label} href={href} className="cursor-pointer transition-colors hover:text-white hover:underline">
              {label}
            </Link>
          ))}
        </nav>

        <span className="hidden h-12 w-px bg-white/20 lg:block" />

        <span className="text-[10px] font-semibold text-white/85">Social links coming soon</span>
        <ul aria-label="Social account icons; links not configured" className="flex items-center gap-3 lg:gap-4">
          {socials.map(({ label, Icon }) => (
            <li key={label} className="text-white/85" title={`${label} account link not configured`}>
              <span className="block">
                <Icon size={18} />
                <span className="sr-only">{label} account link not configured</span>
              </span>
            </li>
          ))}
        </ul>

        <span className="hidden h-12 w-px bg-white/20 lg:block" />

        <div className="flex items-start gap-2.5 text-white/85 lg:ml-auto lg:max-w-[280px]">
          <ShieldCheck size={20} className="shrink-0 text-emerald-400" aria-hidden="true" />
          <div className="text-[10px] font-medium leading-[1.5]">
            <p>Committed to accessible, trusted and compassionate healthcare for everyone.</p>
            <p className="mt-1">
              This information is for general health purposes only and does not replace professional medical advice.
            </p>
            <p className="mt-1 text-center">© 2026 CareSync. All rights reserved.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
