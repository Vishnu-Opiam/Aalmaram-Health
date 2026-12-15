"use client";

import { usePathname } from "next/navigation";
import { CalendarDays, HeartPulse, Home, Palette, ReceiptText, UserRound, Users } from "lucide-react";
import { AppLink as Link } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/agency", label: "Home", icon: Home, exact: true },
  { href: "/agency/trips", label: "Trips", icon: CalendarDays },
  { href: "/agency/travellers", label: "Travellers", icon: UserRound },
  { href: "/agency/package", label: "Package", icon: HeartPulse },
  { href: "/agency/billing", label: "Billing", icon: ReceiptText },
  { href: "/agency/team", label: "Team", icon: Users },
  { href: "/agency/brand", label: "Brand", icon: Palette },
];

export function AgencyNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Agency" className="px-3 py-4">
      <ul className="flex gap-1 overflow-x-auto lg:block lg:space-y-0.5">
        {NAV.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-2 text-[13px] font-medium transition-colors",
                  active ? "bg-teal-50 text-teal-700" : "text-ink-600 hover:bg-sand-100 hover:text-ink-900",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
