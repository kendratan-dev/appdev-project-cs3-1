"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "Book Visit" },
  { href: "/queue", label: "Live Queue" },
  { href: "/records", label: "Visit Records" },
];

export default function NavBar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 w-full bg-[#FFF7FA]/95 backdrop-blur-md border-b border-[#F5D5E2]">
      <div className="w-full px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 min-w-0">
          <span className="h-2.5 w-2.5 rounded-full bg-[#C22567] shrink-0" />
          <span
            style={{ fontFamily: "var(--font-display)" }}
            className="text-xl sm:text-2xl font-semibold tracking-tight text-[#2B1422] truncate"
          >
            Kalinga Queue
          </span>
          <span className="hidden md:inline text-xs uppercase tracking-[0.12em] text-[#8E5A71] font-medium">
            Clinic Intake
          </span>
        </Link>

        <nav aria-label="Primary Navigation" className="flex items-center gap-1.5">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[#2B1422] text-[#FFF7FA]"
                    : "text-[#6D3F54] hover:text-[#2B1422] hover:bg-[#FFEBF2]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}