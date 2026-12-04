"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Briefcase,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  Settings,
  X,
} from "lucide-react";
import { signOutAction } from "@/actions/auth";
import type { BusinessSettings } from "@/types/database";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transaksi", label: "Transaksi Joki", icon: ReceiptText },
  { href: "/mata-kuliah", label: "Mata Kuliah", icon: BookOpen },
  { href: "/jenis-layanan", label: "Jenis Layanan", icon: Briefcase },
  { href: "/laporan", label: "Laporan Pendapatan", icon: BarChart3 },
  { href: "/pengaturan", label: "Pengaturan", icon: Settings },
] as const;

interface AppShellProps {
  ownerEmail: string;
  settings: BusinessSettings;
  children: React.ReactNode;
}

export function AppShell({ ownerEmail, settings, children }: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function handleLogout() {
    startTransition(async () => {
      await signOutAction();
    });
  }

  const initials = settings.owner_name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "JM";

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-[#E5E7EB] px-5">
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 min-w-0"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#172B4D] text-white">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path
                d="M4 7.5C4 5.84315 5.34315 4.5 7 4.5H17C18.6569 4.5 20 5.84315 20 7.5V16.5C20 18.1569 18.6569 19.5 17 19.5H7C5.34315 19.5 4 18.1569 4 16.5V7.5Z"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <path
                d="M8 13.5L10.75 16L16 9.5"
                stroke="#34D399"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-[#172B4D]">
              {settings.business_name || "JOKI MANAGEMENT"}
            </p>
            <p className="truncate text-[11px] text-slate-400">
              Revenue Workspace
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Tutup menu navigasi"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-2.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Menu Utama
        </p>
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#EAF5EF] text-[#16845B]"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-[#172B4D]"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-[#16845B]" : "text-slate-400"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Bottom Profile, Website Info & Logout */}
      <div className="border-t border-[#E5E7EB] p-3.5 space-y-3">
        <div className="flex items-center gap-2.5 rounded-lg bg-[#F7F8FA] p-2.5 border border-[#E5E7EB]/80">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#172B4D] text-xs font-semibold text-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#172B4D]">
              {settings.owner_name}
            </p>
            <p className="truncate text-[11px] text-slate-500">{ownerEmail}</p>
          </div>
        </div>

        <div className="flex items-center justify-between px-1 text-[11px] text-slate-400">
          <span>JOKI MANAGEMENT</span>
          <span className="inline-flex items-center gap-1 text-[#16845B]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#16845B]" />
            Cloud Sync
          </span>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={isPending}
          className="flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 disabled:opacity-60 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{isPending ? "Keluar..." : "Logout"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F7F8FA]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-[#E5E7EB]">
        {sidebarContent}
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E5E7EB] bg-white px-4 lg:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Buka menu navigasi"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#172B4D] hover:bg-slate-50"
          >
            <Menu className="h-4 w-4" />
          </button>
          <span className="truncate text-sm font-semibold text-[#172B4D]">
            {settings.business_name || "JOKI MANAGEMENT"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF5EF] px-2.5 py-1 text-[11px] font-medium text-[#16845B]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#16845B]" />
            Aktif
          </span>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#172B4D]/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full border-r border-[#E5E7EB] bg-white shadow-xl">
            {sidebarContent}
          </div>
        </div>
      ) : null}

      {/* Main Content */}
      <main className="flex-1 min-w-0 lg:pl-64">
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  );
}
