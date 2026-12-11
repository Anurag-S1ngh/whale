"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/today", label: "Today" },
  { href: "/impact", label: "Impact" },
  { href: "/upload", label: "Your bakery" },
  { href: "/method", label: "Method" },
];

export function Nav() {
  const path = usePathname();
  return (
    <header className="border-b border-line bg-paper/90 backdrop-blur sticky top-0 z-20">
      <nav className="mx-auto max-w-6xl flex items-center justify-between px-6 h-14" aria-label="Main">
        <Link href="/" className="font-serif text-xl font-semibold tracking-tight">
          Proof<span className="text-crust">.</span>
        </Link>
        <ul className="flex gap-1 text-sm">
          {LINKS.map((l) => {
            const active = path.startsWith(l.href);
            return (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-md px-3 py-1.5 transition-colors ${
                    active ? "bg-ink text-paper" : "text-ink-2 hover:text-ink hover:bg-paper-2"
                  }`}
                >
                  {l.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
