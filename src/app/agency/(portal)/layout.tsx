import { LogOut } from "lucide-react";
import { AgencyNav } from "@/components/agency/nav";
import { AppLink as Link } from "@/components/ui/primitives";
import { requireAgencyPage } from "@/lib/auth/guards";
import { initials } from "@/lib/utils";
import { agencySignOutAction } from "../actions";

/**
 * The agency portal shell (AC3). Pages run their own guard too: a layout does
 * not re-run on every navigation, and the agreement page must open before the
 * agreement is accepted.
 */
export default async function AgencyPortalLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAgencyPage({ allowBeforeAgreement: true });
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <a
        href="#agency-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:shadow"
      >
        Skip to content
      </a>
      <aside className="shrink-0 border-b border-sand-200 bg-white lg:min-h-screen lg:w-60 lg:border-b-0 lg:border-r">
        <div className="px-5 py-4">
          <Link href="/agency" className="block">
            <p className="truncate font-serif text-[17px] leading-tight tracking-tight text-ink-900">{user.agency.name}</p>
            <p className="text-[11px] uppercase tracking-[0.12em] text-ink-400">with Aal Care</p>
          </Link>
        </div>
        {user.agreementAccepted ? <AgencyNav /> : null}
        <div className="border-t border-sand-200 px-3 py-3">
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-100 text-[11px] font-semibold text-teal-700">
              {initials(user.name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-ink-800">{user.name}</p>
              <p className="truncate text-[11px] text-ink-400">{user.role === "OWNER" ? "Owner" : "Agent"}</p>
            </div>
          </div>
          <form action={agencySignOutAction}>
            <button
              type="submit"
              className="mt-1 flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium text-ink-500 transition-colors hover:bg-sand-100 hover:text-ink-900"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <main id="agency-content" className="min-w-0 flex-1">
        <div className="mx-auto max-w-[1200px] px-5 py-7 lg:px-8">{children}</div>
      </main>
    </div>
  );
}
