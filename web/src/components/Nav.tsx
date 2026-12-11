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

export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="bg-bright text-forest">
      <nav className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-5 md:px-8" aria-label="Main">
        <div className="flex items-center gap-8">
          <Link href="/" className="display text-[28px] leading-none tracking-tight" aria-label="Proof, home">
            Proof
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
            Replay a real day
          </Link>
          <button
            type="button"
            className="pill pill-secondary px-4 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </nav>

      {open && (
        <ul id="mobile-menu" className="flex flex-col gap-1 border-t border-forest/15 px-5 pt-3 pb-5 lg:hidden">
          {LINKS.map((l) => (
            <li key={l.href}>
              <NavLink href={l.href} label={l.label} active={path.startsWith(l.href)} block onNavigate={() => setOpen(false)} />
            </li>
          ))}
          <li className="pt-2 sm:hidden">
            <Link href="/today" className="pill pill-primary w-full" onClick={() => setOpen(false)}>
              Replay a real day
            </Link>
          </li>
        </ul>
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
      className={`flex min-h-11 items-center rounded-full px-4 text-[15px] font-semibold whitespace-nowrap transition-colors ${
        block ? "text-lg" : ""
      } ${active ? "bg-forest text-bright" : "hover:bg-tint"}`}
    >
      {label}
    </Link>
  );
}
