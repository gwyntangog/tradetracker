"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Home" },
  { href: "/trades", label: "History" },
  { href: "/stats", label: "Stats" },
  { href: "/binder", label: "Trade binder" },
  { href: "/friends", label: "Friends" },
  { href: "/account", label: "Account" },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <header className="nav">
      <img
        className="nav-leafeon"
        src="/leafeon-run.gif"
        alt=""
        aria-hidden="true"
      />
      <div className="nav-inner">
        <Link className="brand" href="/">
          <img src="/logo.png" alt="" width={36} height={36} />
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
