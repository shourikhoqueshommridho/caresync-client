"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  CirclePlay,
  House,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  Search,
  Sparkles,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import UserAvatar from "@/components/UserAvatar";
import { getRoleHomeRoute } from "@/lib/auth";
import { routes } from "@/lib/routes";
import { LogoMark } from "./Icons";

const navigation: {
  label: string;
  href: string;
  icon: LucideIcon;
  dropdown?: boolean;
}[] = [
  { label: "Home", href: routes.home, icon: House },
  { label: "Find Specialists", href: routes.specialistSearch, icon: Search },
  { label: "Clinics & Departments", href: routes.departments, icon: LayoutGrid, dropdown: true },
  { label: "How It Works", href: routes.howItWorks, icon: CirclePlay },
  { label: "AI Health Assistant", href: routes.hero, icon: Sparkles },
];

export default function Navbar({ activeHref = routes.home }: { activeHref?: string }) {
  const router = useRouter();
  const { user, isAuthenticated, isInitializing, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const menuRef = useRef<HTMLElement | null>(null);
  const toggleRef = useRef<HTMLButtonElement | null>(null);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const firstLinkRef = useRef<HTMLAnchorElement | null>(null);

  const closeMenu = useCallback((returnFocus = false) => {
    setMenuOpen(false);
    if (returnFocus) toggleRef.current?.focus();
  }, []);

  const dashboardHref = user
    ? getRoleHomeRoute(user.role, user.operatorApprovalStatus)
    : routes.dashboard;

  const dashboardLabel =
    user?.role === "ADMIN"
      ? "Admin Panel"
      : user?.role === "OPERATOR"
        ? user.operatorApprovalStatus === "APPROVED"
          ? "Operator Panel"
          : "Approval Status"
        : "Dashboard";

  const handleLogout = useCallback(async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      setAccountMenuOpen(false);
      closeMenu(false);
      router.push(routes.login);
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  }, [closeMenu, isLoggingOut, logout, router]);

  useEffect(() => {
    if (!accountMenuOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (!accountMenuRef.current?.contains(event.target)) {
        setAccountMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAccountMenuOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [accountMenuOpen]);

  useEffect(() => {
    if (!menuOpen) return;

    firstLinkRef.current?.focus();

    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      const target = event.target;
      if (!menuRef.current?.contains(target) && !toggleRef.current?.contains(target)) {
        closeMenu();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMenu(true);
    };
    const onResize = () => {
      if (window.innerWidth >= 1280) closeMenu();
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [menuOpen, closeMenu]);

  return (
    <header className="relative z-40">
      <div className="mx-auto flex h-[70px] max-w-[1640px] items-center gap-6 px-5 sm:px-8 lg:px-12">
        <Link href={routes.home} aria-label="CareSync home" className="flex shrink-0 items-center gap-2.5">
          <LogoMark size={42} />
          <span className="flex flex-col">
            <span className="text-[21px] font-extrabold leading-none tracking-tight text-navy">
              Care<span className="text-primary">Sync</span>
            </span>
            <span className="mt-0.5 text-[10px] font-semibold tracking-tight text-slate-ink/90">
              Better Care. Brighter Life.
            </span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="ml-4 hidden items-center gap-1 xl:flex">
          {navigation.map(({ label, href, icon: Icon, dropdown }) => {
            const active = href === activeHref;
            return (
              <Link
                key={label}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-2 text-[12.5px] font-bold transition-colors ${
                  active
                    ? "bg-[#dce8fe] text-primary"
                    : "text-slate-ink hover:bg-white/70 hover:text-navy"
                }`}
              >
                <Icon size={15} strokeWidth={2.2} aria-hidden="true" />
                {label}
                {dropdown && <ChevronDown size={13} strokeWidth={2.4} aria-hidden="true" />}
                {active && <span className="sr-only">(current page)</span>}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2.5">
          {!isInitializing && isAuthenticated && user ? (
            <div ref={accountMenuRef} className="relative hidden xl:block">
              <button
                type="button"
                aria-expanded={accountMenuOpen}
                aria-haspopup="menu"
                onClick={() => setAccountMenuOpen((open) => !open)}
                className="flex cursor-pointer items-center gap-2 rounded-full border border-[#d9e4f7] bg-white/90 px-3.5 py-1.5 text-[12px] font-bold text-navy shadow-sm transition-colors hover:bg-white focus-visible:outline"
              >
                <UserAvatar
                  src={user.profileImage}
                  name={user.name}
                  className="size-7"
                  fallbackMode="icon"
                  fallbackClassName="bg-[#edf3ff] text-primary"
                  iconSize={15}
                />
                <span className="max-w-[140px] truncate">{user.name}</span>
                <ChevronDown size={13} strokeWidth={2.4} aria-hidden="true" />
              </button>

              {accountMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-[46px] w-56 rounded-2xl border border-[#e4ecf9] bg-white p-2 shadow-[0_20px_40px_-20px_rgba(9,30,92,0.35)]"
                >
                  <div className="border-b border-[#eef2fa] px-3 py-2">
                    <p className="truncate text-[13px] font-extrabold text-navy">{user.name}</p>
                    <p className="truncate text-[11px] font-medium text-slate-ink">{user.email}</p>
                    <span className="mt-1 inline-flex rounded-full bg-[#edf3ff] px-2 py-0.5 text-[10px] font-bold text-[#174ca7]">
                      {user.role}
                      {user.role === "OPERATOR" && user.operatorApprovalStatus
                        ? ` · ${user.operatorApprovalStatus}`
                        : ""}
                    </span>
                  </div>
                  <Link
                    role="menuitem"
                    href={dashboardHref}
                    onClick={() => setAccountMenuOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-[12.5px] font-bold text-navy transition-colors hover:bg-[#f4f7ff]"
                  >
                    <LayoutDashboard size={15} className="text-primary" aria-hidden="true" />
                    {dashboardLabel}
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    disabled={isLoggingOut}
                    onClick={() => void handleLogout()}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-[12.5px] font-bold text-[#98263d] transition-colors hover:bg-[#fff1f3] disabled:opacity-60"
                  >
                    <LogOut size={15} aria-hidden="true" />
                    {isLoggingOut ? "Logging out…" : "Logout"}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                href={routes.login}
                className="hidden cursor-pointer rounded-full border border-[#d9e4f7] bg-white/80 px-5 py-2 text-[12px] font-bold text-navy shadow-sm transition-colors hover:bg-white xl:block"
              >
                Login
              </Link>
              <Link
                href={routes.register}
                className="hidden cursor-pointer rounded-full bg-primary px-5 py-2 text-[12px] font-bold text-white shadow-[0_8px_18px_-10px_rgba(10,92,245,0.9)] transition-colors hover:bg-blue-800 xl:block"
              >
                Register
              </Link>
            </>
          )}
          <button
            ref={toggleRef}
            type="button"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => (menuOpen ? closeMenu(true) : setMenuOpen(true))}
            className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-white/80 text-navy shadow-sm ring-1 ring-[#d9e4f7] transition-colors hover:bg-white xl:hidden"
          >
            {menuOpen ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <nav
        ref={menuRef}
        id="mobile-navigation"
        aria-label="Mobile navigation"
        hidden={!menuOpen}
        className="absolute inset-x-4 top-[64px] rounded-2xl border border-[#e4ecf9] bg-white p-3 shadow-[0_20px_40px_-20px_rgba(9,30,92,0.35)] xl:hidden"
      >
        <ul className="flex flex-col gap-1">
          {navigation.map(({ label, href, icon: Icon, dropdown }, index) => {
            const active = href === activeHref;
            return (
              <li key={label}>
                <Link
                  ref={index === 0 ? firstLinkRef : undefined}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => closeMenu(true)}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-bold transition-colors ${
                    active ? "bg-[#dce8fe] text-primary" : "text-slate-ink hover:bg-[#f4f7ff]"
                  }`}
                >
                  <Icon size={17} aria-hidden="true" />
                  <span className="flex-1">{label}</span>
                  {dropdown && <ChevronDown size={14} aria-hidden="true" />}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-3 border-t border-[#eef2fa] pt-3">
          {!isInitializing && isAuthenticated && user ? (
            <div className="space-y-2">
              <div className="rounded-xl bg-[#f4f7ff] px-3 py-2">
                <p className="truncate text-[13px] font-extrabold text-navy">{user.name}</p>
                <p className="truncate text-[11px] font-medium text-slate-ink">{user.email}</p>
                <span className="mt-1 inline-flex rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#174ca7]">
                  {user.role}
                  {user.role === "OPERATOR" && user.operatorApprovalStatus
                    ? ` · ${user.operatorApprovalStatus}`
                    : ""}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href={dashboardHref}
                  onClick={() => closeMenu(true)}
                  className="cursor-pointer rounded-full border border-[#d9e4f7] px-4 py-2.5 text-center text-[12px] font-bold text-navy transition-colors hover:bg-[#f4f7ff]"
                >
                  {dashboardLabel}
                </Link>
                <button
                  type="button"
                  disabled={isLoggingOut}
                  onClick={() => void handleLogout()}
                  className="cursor-pointer rounded-full bg-[#fff1f3] px-4 py-2.5 text-center text-[12px] font-bold text-[#98263d] transition-colors hover:bg-[#ffe4e8] disabled:opacity-60"
                >
                  {isLoggingOut ? "Logging out…" : "Logout"}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Link
                href={routes.login}
                onClick={() => closeMenu(true)}
                className="cursor-pointer rounded-full border border-[#d9e4f7] px-4 py-2.5 text-center text-[12px] font-bold text-navy transition-colors hover:bg-[#f4f7ff]"
              >
                Login
              </Link>
              <Link
                href={routes.register}
                onClick={() => closeMenu(true)}
                className="cursor-pointer rounded-full bg-primary px-4 py-2.5 text-center text-[12px] font-bold text-white transition-colors hover:bg-blue-800"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
