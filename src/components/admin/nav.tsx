"use client";

import { AppLink as Link } from "@/components/ui/primitives";
import { usePathname } from "next/navigation";
import {
  Boxes,
  HeartPulse,
  Briefcase,
  Handshake,
  Building2,
  CalendarRange,
  ClipboardList,
  BarChart3,
  MessageSquareQuote,
  ReceiptText,
  LayoutDashboard,
  Layers,
  Newspaper,
  Sparkles,
  Package,
  Users,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/clients", label: "Clients", icon: Users },
  { href: "/admin/agencies", label: "Agencies", icon: Handshake },
  { href: "/admin/agency-enquiries", label: "Agency requests", icon: Briefcase },
  { href: "/admin/trips", label: "Trips", icon: CalendarRange },
  { href: "/admin/ops", label: "Operations", icon: ClipboardList },
  { href: "/admin/billing", label: "Billing", icon: ReceiptText },
  { href: "/admin/feedback", label: "Feedback", icon: MessageSquareQuote },
  { href: "/admin/reports", label: "Reports", icon: BarChart3 },
  { href: "/admin/health-check", label: "Health check", icon: HeartPulse },
  { href: "/admin/standards", label: "Standards", icon: ShieldCheck },
  { href: "/admin/vendors", label: "Vendors", icon: Building2 },
  { href: "/admin/modules", label: "Modules", icon: Layers },
  { href: "/admin/catalogues", label: "Catalogues", icon: Boxes },
  { href: "/admin/components", label: "Components", icon: Package },
  { href: "/admin/feed", label: "Feed", icon: Newspaper },
  { href: "/admin/ai-runs", label: "AI runs", icon: Sparkles },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Primary" className="px-3 py-4">
      <ul className="space-y-0.5">
        {NAV.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                // Every admin route runs several database queries. Prefetching all
                // seven on render put a needless burst of load on the database
                // for navigation the user may never make.
                prefetch={false}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium transition-colors",
                  active
                    ? "bg-teal-50 text-teal-700"
                    : "text-ink-600 hover:bg-sand-100 hover:text-ink-900",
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
