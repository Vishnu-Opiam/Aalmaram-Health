"use client";

import { useEffect, useRef } from "react";
import type { FormState } from "@/lib/validation/form";

/**
 * Navigates once an action has reported success with a destination.
 *
 * See the note on FormState.redirectTo: calling redirect() inside an action
 * that backs useActionState can deadlock React's transition, leaving the form
 * stuck on its pending label even though the write succeeded. Doing the
 * navigation here - after the action state has settled - avoids that entirely.
 */
export function useActionRedirect(state: FormState) {
  // Guards against navigating twice for one result. A second assign() would
  // abort the first, which leaves the browser in a confusing half-navigated
  // state (and made end-to-end navigation flaky).
  const navigatedTo = useRef<string | null>(null);

  useEffect(() => {
    if (state.status !== "success" || !state.redirectTo) return;
    if (navigatedTo.current === state.redirectTo) return;
    navigatedTo.current = state.redirectTo;

    // A full document navigation, deliberately, rather than router.push() or
    // router.refresh().
    //
    // Next's client-side router does not reliably complete a transition that
    // was started from a Server Action here: the write commits, the server
    // renders and serves the destination, and the browser still sits on the old
    // screen with the submit button stuck on its pending label. It is
    // intermittent, which is worse than consistently broken - an admin would
    // sometimes see a stale itinerary and not know it.
    //
    // These are internal, low-traffic screens. One page load per mutation is a
    // cheap price for always showing the truth.
    window.location.assign(state.redirectTo);
  }, [state]);
}
