"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  LogOut,
  Menu,
  X,
  type LucideIcon,
} from "lucide-react";
import { LogoMark } from "@/components/Icons";
import UserAvatar from "@/components/UserAvatar";
import { useAuth } from "@/components/auth/AuthProvider";
import { routes } from "@/lib/routes";

export type DashboardNavItem<T extends string> = {
  id: T;
  label: string;
  icon: LucideIcon;
  badge?: string;
  disabled?: boolean;
};

type DashboardShellProps<T extends string> = {
  portalLabel: string;
  pageTitle: string;
  pageSubtitle: string;
  roleBadgeLabel: string;
  roleBadgeClassName: string;
  sidebarAccentClassName: string;
  activeItemClassName: string;
  navItems: readonly DashboardNavItem<T>[];
  activeSection: T;
  onSelectSection: (section: T) => void;
  headerAction?: ReactNode;
  children: ReactNode;
};

export default function DashboardShell<T extends string>({
  portalLabel,
  pageTitle,
  pageSubtitle,
  roleBadgeLabel,
  roleBadgeClassName,
  sidebarAccentClassName,
  activeItemClassName,
  navItems,
  activeSection,
  onSelectSection,
  headerAction,
  children,
}: DashboardShellProps<T>) {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = useCallback(async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      router.push(routes.login);
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  }, [isLoggingOut, logout, router]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [sidebarOpen]);


  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-5 py-5">
        <Link href={routes.home} className="flex items-center gap-2.5">
          <LogoMark size={36} />
          <div className="flex flex-col">
            <span className="text-[18px] font-extrabold leading-none tracking-tight text-white">
              CareSync
            </span>
            <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-white/70">
              {portalLabel}
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="inline-flex size-8 items-center justify-center rounded-lg text-white/75 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <nav aria-label={`${portalLabel} navigation`} className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map(({ id, label, icon: Icon, badge, disabled }) => {
          const isActive = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                onSelectSection(id);
                setSidebarOpen(false);
              }}
              aria-current={isActive ? "page" : undefined}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13px] font-semibold transition-colors ${
                isActive
                  ? activeItemClassName
                  : disabled
                    ? "text-white/45 hover:bg-white/5 hover:text-white/70"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon size={17} className="shrink-0" aria-hidden="true" />
              <span className="flex-1 truncate">{label}</span>
              {badge && (
                <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white/90">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3 space-y-1.5">
        <Link
          href={routes.home}
          className="flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-[12.5px] font-semibold text-white! transition-colors hover:bg-white/10 hover:text-white!"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          Back to CareSync Site
        </Link>
        <button
          type="button"
          disabled={isLoggingOut}
          onClick={() => void handleLogout()}
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2 text-left text-[12.5px] font-semibold text-rose-200 transition-colors hover:bg-rose-500/20 hover:text-white disabled:opacity-60"
        >
          <LogOut size={15} aria-hidden="true" />
          {isLoggingOut ? "Logging out…" : "Logout"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f4f7fc] text-navy">
      {/* Desktop sidebar */}
      <aside className={`hidden w-[256px] shrink-0 lg:fixed lg:inset-y-0 lg:flex lg:flex-col ${sidebarAccentClassName}`}>
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#091e5c]/50 backdrop-blur-[1px]"
            aria-hidden="true"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className={`relative z-10 flex w-[264px] max-w-[82vw] flex-col shadow-2xl ${sidebarAccentClassName}`}>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-[256px]">
        <header className="sticky top-0 z-30 border-b border-[#e2eaf6] bg-white/95 backdrop-blur">
          <div className="flex min-h-[72px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#dce6f7] bg-white text-navy hover:bg-[#f4f7ff] lg:hidden"
              >
                <Menu size={18} aria-hidden="true" />
              </button>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-[18px] font-extrabold tracking-tight text-navy sm:text-[21px]">
                    {pageTitle}
                  </h1>
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${roleBadgeClassName}`}>
                    {roleBadgeLabel}
                  </span>
                </div>
                <p className="truncate text-[12px] font-medium text-slate-ink">
                  {pageSubtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {headerAction}
              <div className="flex items-center gap-2.5 rounded-full border border-[#e2eaf6] bg-[#f8faff] py-1 pl-1 pr-3">
                <UserAvatar
                  src={user?.profileImage}
                  name={user?.name}
                  className="size-8"
                  fallbackMode="initial"
                  fallbackClassName="bg-primary text-[12px] font-extrabold text-white"
                />
                <div className="hidden min-w-0 sm:block">
                  <p className="max-w-[130px] truncate text-[12px] font-extrabold leading-tight text-navy">
                    {user?.name ?? "Account"}
                  </p>
                  <p className="max-w-[130px] truncate text-[10px] font-medium text-slate-ink">
                    {user?.email ?? ""}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
