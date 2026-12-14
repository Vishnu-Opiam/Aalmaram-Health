import { Suspense } from "react";
import { requireClientPage } from "@/lib/auth/guards";
import { loadPortalBrand } from "@/domain/trips/portal";
import { RevealObserver } from "@/components/portal/kit/reveal";
import { signOutClientAction } from "../actions";
import { PortalHeader, PortalTabBar } from "./portal-nav";

/**
 * The traveller's places: My trip (home), Day by day, Health days, Explore
 * (direct travellers only) and Ask us. A night header on wide screens, a night
 * tab bar on phones, paper in between. Large targets and plain words — most
 * travellers are 55+. Branded per traveller (AC7.1): an agency's own brand
 * names Aal Care only in the footer line.
 */
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const client = await requireClientPage();
  const brand = await loadPortalBrand(client.id);
  const direct = brand.kind === "DIRECT";
  const signOut = (
    <form action={signOutClientAction}>
      <button
        type="submit"
        className="inline-flex min-h-12 items-center text-[16px] font-medium text-night-muted underline-offset-[6px] hover:text-night-ink hover:underline md:text-[17px]"
      >
        Sign out
      </button>
    </form>
  );

  return (
    <>
      <Suspense fallback={null}>
        <PortalHeader signOut={signOut} brand={{ name: brand.displayName, endorsement: brand.endorsement, logoUrl: brand.logoUrl, direct }} />
      </Suspense>
      <main id="trip-content" className="flex-1">
        {children}
      </main>
      {/* The standing disclaimer, quiet. Room below it on phones for the tab bar. */}
      <footer className="mt-16 border-t border-paper-line pb-[calc(64px+env(safe-area-inset-bottom)+24px)] md:mt-28 md:pb-0">
        <div className="pk-frame py-8">
          {/* shortcut: holding wording for the line naming Aal Care under an agency's brand; replace once the lawyer confirms it. */}
          <p className="max-w-[68ch] text-[16px] leading-relaxed text-mist-muted">
            This page is personal to you.{" "}
            {direct
              ? "Aal Care coordinates your trip with independent providers in Kerala"
              : `${brand.displayName} arranges your trip, and Aal Care coordinates it with independent providers in Kerala`}
            ; it does not provide medical advice, diagnosis or treatment. Clinical decisions rest with the providers who
            care for you.
          </p>
        </div>
      </footer>
      <Suspense fallback={null}>
        <PortalTabBar direct={direct} />
      </Suspense>
      <RevealObserver />
    </>
  );
}
