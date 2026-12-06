"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, LayoutDashboard, Map, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const NAV_ITEMS = [
  { href: "/", label: "Resumen", Icon: LayoutDashboard },
  { href: "/mapa", label: "Mapa interactivo", Icon: Map },
  { href: "/municipios", label: "Municipios", Icon: Building2 },
] as const;

function useIsActiveRoute() {
  const pathname = usePathname();
  return (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };
}

function DesktopNavList({ isActive }: { isActive: (href: string) => boolean }) {
  return (
    <nav
      aria-label="Navegación principal"
      className="hidden items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-50/80 p-1 md:flex dark:border-slate-800/80 dark:bg-slate-900/70"
    >
      {NAV_ITEMS.map(({ href, label, Icon }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-all duration-200",
              active
                ? "bg-white text-emerald-900 shadow-xs ring-1 ring-emerald-600/15 dark:bg-emerald-950/80 dark:text-emerald-200 dark:ring-emerald-400/20"
                : "text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-slate-100"
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4 transition-transform duration-200",
                active && "text-emerald-700 dark:text-emerald-300"
              )}
              aria-hidden="true"
            />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function DesktopNavActive() {
  const isActive = useIsActiveRoute();
  return <DesktopNavList isActive={isActive} />;
}

function MobileNavList({
  isActive,
  onNavigate,
}: {
  isActive: (href: string) => boolean;
  onNavigate: () => void;
}) {
  return (
    <nav
      id="mobile-nav-menu"
      aria-label="Navegación móvil"
      className="panel-enter border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-950/95"
    >
      <ul className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ href, label, Icon }) => {
          const active = isActive(href);
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200"
                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function MobileNavActive({ onNavigate }: { onNavigate: () => void }) {
  const isActive = useIsActiveRoute();
  return <MobileNavList isActive={isActive} onNavigate={onNavigate} />;
}

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const toggleBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        toggleBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <header
      className={cn(
        "sticky top-0 z-30 border-b backdrop-blur-md transition-all duration-200",
        scrolled
          ? "border-slate-200/90 bg-white/88 shadow-sm dark:border-slate-800/90 dark:bg-slate-950/88"
          : "border-slate-200 bg-white/95 dark:border-slate-800 dark:bg-slate-950/95"
      )}
    >
      <div
        className={cn(
          "mx-auto flex max-w-7xl items-center justify-between px-4 transition-[height] duration-200 sm:px-6 lg:px-8",
          scrolled ? "h-14" : "h-16"
        )}
      >
        <Link
          href="/"
          className="group flex items-center gap-2.5 text-slate-900 transition-opacity hover:opacity-90 dark:text-slate-100"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-950 ring-1 ring-slate-900/10 transition-transform duration-200 group-hover:scale-105 dark:ring-white/10">
            <Image
              src="/logo-bolivia.png"
              alt="Logo Plataforma SIG Bolivia"
              width={40}
              height={40}
              className="h-full w-full object-contain"
              priority
            />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-sm font-semibold tracking-tight sm:text-base">
              Plataforma SIG Bolivia
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Análisis territorial municipal
            </span>
          </span>
        </Link>

        <Suspense fallback={<DesktopNavList isActive={() => false} />}>
          <DesktopNavActive />
        </Suspense>

        <button
          ref={toggleBtnRef}
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-menu"
          aria-label={mobileOpen ? "Cerrar menú de navegación" : "Abrir menú de navegación"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 md:hidden dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-900"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <Suspense
          fallback={
            <MobileNavList isActive={() => false} onNavigate={() => setMobileOpen(false)} />
          }
        >
          <MobileNavActive onNavigate={() => setMobileOpen(false)} />
        </Suspense>
      )}
    </header>
  );
}
