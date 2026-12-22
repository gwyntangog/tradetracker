"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Home" },
  { href: "/trades", label: "Trades" },
  { href: "/binder", label: "Binder" },
  { href: "/account", label: "Account" },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <header className="nav">
      <div className="nav-inner">
        <Link className="brand" href="/">
          <img src="/moonball.png" alt="" width={36} height={36} />
          <span>Trade Tracker</span>
        </Link>
        <nav className="nav-links" aria-label="Main">
          {links.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={active ? "active" : undefined}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
