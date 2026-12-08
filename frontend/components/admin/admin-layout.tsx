"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { LayoutDashboard, ShoppingBag, Package, Tag, LogOut, ExternalLink, PanelLeftClose, PanelLeftOpen, Menu, X } from "lucide-react";

import { ThemeToggle } from "components/theme/theme-toggle";
import { useAdmin } from "./admin-provider";

const NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Tag },
] as const;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { doLogout } = useAdmin();
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    doLogout();
    setMobileOpen(false);
    router.replace("/admin/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#F6F5F2] text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
      <div className="mx-auto flex min-h-screen max-w-[1800px]">
        <aside className={`hidden shrink-0 border-r border-neutral-200/80 bg-white/70 backdrop-blur transition-[width] duration-200 lg:flex lg:flex-col dark:border-neutral-800 dark:bg-neutral-950/60 ${collapsed ? "w-[88px] px-3 py-5" : "w-[240px] px-4 py-5"}`}>
          <div className={`${collapsed ? "px-0" : "px-1"}`}>
            <Link href="/admin/dashboard" className={`flex items-center ${collapsed ? "justify-center" : "justify-start"}`} aria-label="Poshe admin">
              {collapsed ? (
                <span className="flex w-full items-center justify-center">
                  <Image src="/poshe-logo-light-mode.png" alt="Poshe" width={120} height={40} className="h-auto w-[52px] object-contain dark:hidden" priority />
                  <Image src="/poshe-logo-dark-modes.png" alt="Poshe" width={120} height={40} className="hidden h-auto w-[52px] object-contain dark:block" priority />
                </span>
              ) : (
                <>
                  <Image src="/poshe-logo-light-mode.png" alt="Poshe" width={120} height={40} className="h-9 w-auto dark:hidden" priority />
                  <Image src="/poshe-logo-dark-modes.png" alt="Poshe" width={120} height={40} className="hidden h-9 w-auto dark:block" priority />
                </>
              )}
            </Link>
          </div>

          <div className="mt-5 border-t border-neutral-200/80 dark:border-neutral-800" />

          <div className={`mt-4 ${collapsed ? "px-0" : "px-1"}`}>
            <button
              onClick={() => setCollapsed((v) => !v)}
              className={`flex w-full items-center rounded-xl py-2.5 text-sm text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-100 ${collapsed ? "justify-center px-0" : "gap-3 px-3"}`}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <PanelLeftOpen className="h-4 w-4 shrink-0" /> : <PanelLeftClose className="h-4 w-4 shrink-0" />}
              {!collapsed ? <span>Collapse</span> : null}
            </button>
          </div>

          <nav className="mt-4 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  className={`flex items-center rounded-xl py-2.5 text-sm transition-colors ${collapsed ? "justify-center px-0" : "gap-3 px-3"} ${
                    active
                      ? "bg-[#5C3A21]/8 text-[#5C3A21] ring-1 ring-[#5C3A21]/10 dark:bg-[#F2D28B]/10 dark:text-[#F2D28B] dark:ring-[#F2D28B]/15"
                      : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-100"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed ? item.label : null}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto space-y-1 border-t border-neutral-200/80 pt-4 dark:border-neutral-800">
            <Link
              href="/"
              title={collapsed ? "Storefront" : undefined}
              className={`flex items-center rounded-xl py-2.5 text-sm text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-100 ${collapsed ? "justify-center px-0" : "gap-3 px-3"}`}
            >
              <ExternalLink className="h-4 w-4 shrink-0" />
              {!collapsed ? "Storefront" : null}
            </Link>
            <button
              onClick={handleLogout}
              title={collapsed ? "Sign out" : undefined}
              className={`flex w-full items-center rounded-xl py-2.5 text-sm text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-100 ${collapsed ? "justify-center px-0" : "gap-3 px-3"}`}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!collapsed ? "Sign out" : null}
            </button>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="sticky top-0 z-20 border-b border-neutral-200/80 bg-[#F6F5F2]/85 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/80">
            <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setMobileOpen(true)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 lg:hidden dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300"
                  aria-label="Open menu"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <Link href="/admin/dashboard" className="inline-flex items-center lg:hidden" aria-label="Poshe admin">
                  <Image src="/poshe-logo-light-mode.png" alt="Poshe" width={96} height={32} className="h-8 w-auto dark:hidden" priority />
                  <Image src="/poshe-logo-dark-modes.png" alt="Poshe" width={96} height={32} className="hidden h-8 w-auto dark:block" priority />
                </Link>
                <div className="hidden lg:block">
                  <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400">Admin workspace</p>
                </div>
              </div>
              <div className="ml-auto flex items-center gap-2">
                <div className="[&_button]:rounded-lg [&_button]:p-2"><ThemeToggle /></div>
              </div>
            </div>
          </div>
          <main className="px-4 py-6 sm:px-6">{children}</main>
        </div>

        {mobileOpen ? (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button className="absolute inset-0 bg-neutral-950/30" aria-label="Close menu" onClick={() => setMobileOpen(false)} />
            <aside className="absolute inset-y-0 left-0 flex w-[280px] flex-col border-r border-neutral-200 bg-white px-4 py-5 shadow-xl dark:border-neutral-800 dark:bg-neutral-950">
              <div className="flex items-center justify-between gap-3">
                <Link href="/admin/dashboard" className="inline-flex items-center" aria-label="Poshe admin" onClick={() => setMobileOpen(false)}>
                  <Image src="/poshe-logo-light-mode.png" alt="Poshe" width={120} height={40} className="h-9 w-auto dark:hidden" priority />
                  <Image src="/poshe-logo-dark-modes.png" alt="Poshe" width={120} height={40} className="hidden h-9 w-auto dark:block" priority />
                </Link>
                <button onClick={() => setMobileOpen(false)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 dark:border-neutral-800 dark:text-neutral-400" aria-label="Close menu">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-5 border-t border-neutral-200/80 dark:border-neutral-800" />
              <nav className="mt-4 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${active ? "bg-[#5C3A21]/8 text-[#5C3A21] ring-1 ring-[#5C3A21]/10 dark:bg-[#F2D28B]/10 dark:text-[#F2D28B] dark:ring-[#F2D28B]/15" : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-900"}`}>
                      <Icon className="h-4 w-4 shrink-0" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
              <div className="mt-auto space-y-1 border-t border-neutral-200/80 pt-4 dark:border-neutral-800">
                <Link href="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-900">
                  <ExternalLink className="h-4 w-4 shrink-0" />Storefront
                </Link>
                <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-900">
                  <LogOut className="h-4 w-4 shrink-0" />Sign out
                </button>
              </div>
            </aside>
          </div>
        ) : null}
      </div>
    </div>
  );
}
