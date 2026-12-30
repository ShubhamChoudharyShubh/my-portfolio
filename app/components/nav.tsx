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
        className={`hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-screen lg:shrink-0 border-r border-[#E5DEC9] bg-[#F9F5E9] transition-[width] duration-200 ease-in-out ${
          collapsed ? "lg:w-[76px]" : "lg:w-60"
        }`}
      >
        {/* Logo + Collapse Toggle */}
        <div
          className={`flex h-16 items-center border-b border-[#E5DEC9] ${
            collapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          {!collapsed && (
            <Link href="/" prefetch={true} className="flex items-center min-w-0">
              <Image
                src="/logo.png"
                alt="Logo"
                width={120}
                height={40}
                priority
                className="h-9 w-auto brightness-0 opacity-90"
              />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Show menu names" : "Hide menu names"}
            title={collapsed ? "Show menu names" : "Hide menu names"}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#DED6C1] text-neutral-700 transition-colors hover:bg-[#EFE9D8] hover:text-neutral-900"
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
                    ? "bg-neutral-900 text-[#F9F5E9]"
                    : "text-neutral-700 hover:bg-[#EFE9D8] hover:text-neutral-900"
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={isActive ? 2.2 : 1.8} />
                {!collapsed && <span className="truncate">{name}</span>}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Mobile/Tablet app-style bottom icon tab bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-[#E5DEC9] bg-[#F9F5E9]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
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
                    ? "text-neutral-900"
                    : "text-neutral-600 hover:text-neutral-900"
                }`}
              >
                <span
                  className={`flex h-6 w-10 items-center justify-center rounded-full transition-colors ${
                    isActive
                      ? "bg-neutral-900 text-[#F9F5E9]"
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
