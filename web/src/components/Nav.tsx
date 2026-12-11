"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const LINKS = [
  { href: "/today", label: "Today" },
  { href: "/impact", label: "Impact" },
  { href: "/upload", label: "Your bakery" },
  { href: "/method", label: "Method" },
];

export function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
      <path d="M4.5 2.8v10.4c0 .6.7 1 1.2.6l7.6-5.2a.75.75 0 0 0 0-1.2L5.7 2.2c-.5-.4-1.2 0-1.2.6Z" fill="currentColor" />
    </svg>
  );
}

export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur print:hidden">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 md:px-8" aria-label="Main">
        <div className="flex items-center gap-8">
          <Link href="/" className="heading text-[24px]" aria-label="Whale, home">
            Whale
          </Link>
          <ul className="hidden items-center gap-1 lg:flex">
            {LINKS.map((l) => (
              <li key={l.href}>
                <NavLink href={l.href} label={l.label} active={path.startsWith(l.href)} />
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/today" className="pill pill-primary hidden sm:inline-flex">
            <PlayIcon />
            Replay a real day
          </Link>
          <button
            type="button"
            className="pill pill-secondary lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </nav>

      {open && (
        <div id="mobile-menu" className="pop px-5 pb-5 lg:hidden" style={{ transformOrigin: "top right" }}>
          <ul className="card flex flex-col gap-1 p-3">
            {LINKS.map((l) => (
              <li key={l.href}>
                <NavLink href={l.href} label={l.label} active={path.startsWith(l.href)} block onNavigate={() => setOpen(false)} />
              </li>
            ))}
            <li className="pt-2 sm:hidden">
              <Link href="/today" className="pill pill-primary w-full" onClick={() => setOpen(false)}>
                <PlayIcon />
                Replay a real day
              </Link>
            </li>
          </ul>
        </div>
      )}
    </header>
  );
}

function NavLink({
  href,
  label,
  active,
  block,
  onNavigate,
}: {
  href: string;
  label: string;
  active: boolean;
  block?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-11 items-center rounded-full px-4 text-[15px] font-medium whitespace-nowrap transition-colors ${
        block ? "text-base" : ""
      } ${active ? "bg-cream text-ink" : "text-body hover:bg-cream-2 hover:text-ink"}`}
    >
      {label}
    </Link>
  );
}
