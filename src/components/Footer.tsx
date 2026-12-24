import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { FacebookLogo, LinkedinLogo, LogoMark, XLogo } from "./Icons";
import { routes } from "@/lib/routes";

function InstagramLogo({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2.5" y="2.5" width="19" height="19" rx="5" ry="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

const quickLinks = [
  { label: "Home", href: routes.home },
  { label: "Find Specialists", href: routes.specialistSearch },
  { label: "Clinics & Departments", href: routes.departments },
  { label: "About Us", href: routes.about },
  { label: "Contact Us", href: routes.contact },
];

const socials = [
  {
    label: "Facebook",
    href: "https://www.facebook.com/",
    ariaLabel: "Facebook (opens in a new tab)",
    Icon: FacebookLogo,
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/",
    ariaLabel: "Instagram (opens in a new tab)",
    Icon: InstagramLogo,
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/",
    ariaLabel: "LinkedIn (opens in a new tab)",
    Icon: LinkedinLogo,
  },
  {
    label: "X",
    href: "https://x.com/",
    ariaLabel: "X (Twitter) (opens in a new tab)",
    Icon: XLogo,
  },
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

        <ul aria-label="Social media links" className="flex items-center gap-3 lg:gap-4">
          {socials.map(({ label, href, ariaLabel, Icon }) => (
            <li key={label}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={ariaLabel}
                title={label}
                className="block rounded-md p-1 text-white/85 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <Icon size={18} />
              </a>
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
