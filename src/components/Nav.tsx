"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Overview", icon: "▦" },
  { href: "/properties", label: "Properties", icon: "🏢" },
  { href: "/tenants", label: "Tenants", icon: "👥" },
  { href: "/rent", label: "Rent", icon: "₹" },
  { href: "/maintenance", label: "Repairs", icon: "🛠️" },
];

export function Nav() {
  const path = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {LINKS.map((l) => {
        const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${active ? "bg-indigo-50 font-medium text-indigo-700" : "text-slate-600 hover:bg-slate-100"}`}
          >
            <span className="w-5 text-center">{l.icon}</span>
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
