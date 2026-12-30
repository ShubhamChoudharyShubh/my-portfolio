"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { ThemeSwitch } from "./theme-switch";

const navItems = {
  "/": { name: "Home" },
  "/projects": { name: "Projects" },
  "/skills": { name: "Skills" },
  "/experience": { name: "Experience" },
  "/education": { name: "Education" },
};

export function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname();

  const toggleMenu = () => setIsMenuOpen((prev) => !prev);
  const closeMenu = () => setIsMenuOpen(false);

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
            {Object.entries(navItems).map(([path, { name }]) => {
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

          {/* Mobile/Tablet top bar: ONLY Dark/Light toggle (no menu icon here) */}
          <div className="flex items-center lg:hidden">
            <ThemeSwitch />
          </div>
        </div>
      </nav>

      {/* Mobile/Tablet bottom menu overlay & drawer */}
      {isMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px] lg:hidden"
          onClick={closeMenu}
          aria-hidden
        />
      )}

      <div className="fixed inset-x-0 bottom-4 z-50 flex flex-col items-center px-4 lg:hidden pointer-events-none">
        {/* Expanded pages sheet above bottom menu button */}
        <div
          id="mobile-bottom-nav"
          aria-hidden={!isMenuOpen}
          className={`mb-2 w-full max-w-sm origin-bottom transition-all duration-200 ease-out ${
            isMenuOpen
              ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
              : "pointer-events-none translate-y-3 scale-95 opacity-0"
          }`}
        >
          <div className="grid grid-cols-1 gap-1 rounded-2xl border border-neutral-200 bg-white/95 p-2 shadow-xl backdrop-blur-md dark:border-neutral-700 dark:bg-neutral-900/95">
            {Object.entries(navItems).map(([path, { name }]) => {
              const isActive = pathname === path;
              return (
                <Link
                  key={path}
                  href={path}
                  onClick={closeMenu}
                  className={`rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                      : "text-neutral-800 hover:bg-neutral-100 dark:text-neutral-100 dark:hover:bg-neutral-800"
                  }`}
                >
                  {name}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Bottom Menu toggle button */}
        <button
          type="button"
          onClick={toggleMenu}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-bottom-nav"
          aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white/95 px-5 py-2.5 text-sm font-semibold text-neutral-900 shadow-lg backdrop-blur-md transition active:scale-95 dark:border-neutral-700 dark:bg-neutral-900/95 dark:text-neutral-50"
        >
          {isMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          <span>{isMenuOpen ? "Close" : "Menu"}</span>
        </button>
      </div>
    </>
  );
}
