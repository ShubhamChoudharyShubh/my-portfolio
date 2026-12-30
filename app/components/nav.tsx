"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Briefcase,
  Code2,
  GraduationCap,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
  Wrench,
} from "lucide-react";
import { ThemeSwitch } from "./theme-switch";

const navItems = [
  { path: "/", name: "Home", shortName: "Home", icon: Home },
  { path: "/projects", name: "Projects", shortName: "Projects", icon: Code2 },
  { path: "/skills", name: "Skills", shortName: "Skills", icon: Wrench },
  { path: "/experience", name: "Experience", shortName: "Work", icon: Briefcase },
  { path: "/education", name: "Education", shortName: "Study", icon: GraduationCap },
];

export function Navbar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <>
      {/* Desktop Left Sidebar Navbar (lg+) — hidden on mobile & tablet */}
      <aside
        aria-label="Sidebar navigation"
        className={`hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-screen lg:shrink-0 border-r border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950 transition-[width] duration-200 ease-in-out ${
          collapsed ? "lg:w-[76px]" : "lg:w-60"
        }`}
      >
        {/* Logo + Collapse Toggle */}
        <div
          className={`flex h-16 items-center border-b border-neutral-200 dark:border-neutral-800 ${
            collapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          {!collapsed && (
            <Link href="/" className="flex items-center min-w-0">
              <Image
                src="/logo.png"
                alt="Logo"
                width={120}
                height={40}
                priority
                className="site-logo h-9 w-auto"
              />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Show menu names" : "Hide menu names"}
            title={collapsed ? "Show menu names" : "Hide menu names"}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900 dark:hover:text-neutral-50"
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5">
          {navItems.map(({ path, name, icon: Icon }) => {
            const isActive = pathname === path;
            return (
              <Link
                key={path}
                href={path}
                prefetch={true}
                title={collapsed ? name : undefined}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center rounded-xl text-sm font-medium transition-colors ${
                  collapsed ? "justify-center px-2 py-2.5" : "gap-3 px-3.5 py-2.5"
                } ${
                  isActive
                    ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                    : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-50"
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={isActive ? 2.2 : 1.8} />
                {!collapsed && <span className="truncate">{name}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Dark/Light Toggle */}
        <div
          className={`border-t border-neutral-200 p-3 dark:border-neutral-800 flex items-center ${
            collapsed ? "justify-center" : "justify-between px-4"
          }`}
        >
          {!collapsed && (
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Theme
            </span>
          )}
          <ThemeSwitch />
        </div>
      </aside>

      {/* Mobile/Tablet app-style bottom icon tab bar (no top logo/dark icon on mobile) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-neutral-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-950/95 lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {navItems.map(({ path, name, shortName, icon: Icon }) => {
            const isActive = pathname === path;
            return (
              <Link
                key={path}
                href={path}
                prefetch={true}
                aria-label={name}
                aria-current={isActive ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium transition-colors ${
                  isActive
                    ? "text-neutral-900 dark:text-neutral-50"
                    : "text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                }`}
              >
                <span
                  className={`flex h-6 w-10 items-center justify-center rounded-full transition-colors ${
                    isActive
                      ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                      : "bg-transparent"
                  }`}
                >
                  <Icon className="h-[17px] w-[17px]" strokeWidth={isActive ? 2.2 : 1.8} />
                </span>
                <span className="leading-none">{shortName}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
