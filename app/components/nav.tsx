"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, Code2, GraduationCap, Home, Wrench } from "lucide-react";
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

  return (
    <>
      <nav className="relative mb-7 py-2 w-full">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center">
            <Image
              src="/logo.png"
              alt="Logo"
              width={120}
              height={40}
              priority
              className="h-10 w-auto"
            />
          </Link>

          {/* Desktop nav links — visible on lg+ */}
          <div className="hidden lg:flex items-center gap-1">
            {navItems.map(({ path, name }) => {
              const isActive = pathname === path;
              return (
                <Link
                  key={path}
                  href={path}
                  className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-neutral-100 text-neutral-900 dark:bg-neutral-800 dark:text-neutral-50"
                      : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                  }`}
                >
                  {name}
                </Link>
              );
            })}
            <div className="ml-2">
              <ThemeSwitch />
            </div>
          </div>

          {/* Mobile/Tablet top bar: ONLY Dark/Light toggle */}
          <div className="flex items-center lg:hidden">
            <ThemeSwitch />
          </div>
        </div>
      </nav>

      {/* Mobile/Tablet app-style bottom icon tab bar */}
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
                aria-label={name}
                aria-current={isActive ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                  isActive
                    ? "text-neutral-900 dark:text-neutral-50"
                    : "text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                }`}
              >
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                    isActive
                      ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                      : "bg-transparent"
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.2 : 1.8} />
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
