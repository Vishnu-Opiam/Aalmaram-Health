/** Shared by the site header (client), footer and pages (server). Order from the Positioning Brief §5. */
export const SITE_MENU = [
  { href: "/health-check", label: "The Health Check" },
  { href: "/your-week", label: "Your week" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/is-it-safe", label: "Is it safe?" },
  { href: "/why-kerala", label: "Why Kerala" },
  { href: "/about", label: "About" },
  { href: "/for-travel-agencies", label: "For travel agencies" },
];

/** The one filled button on the site: lamp brass, fully round. Marked so tests can count one per screen. */
export const ctaClass =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-brass px-6 text-[17px] font-medium text-night transition-[background-color,transform] duration-200 hover:bg-brass-bright active:scale-[0.98] focus-visible:outline-offset-4";

/** A quiet second action beside the button: text with an underline that grows on hover. */
export const textLinkClass =
  "inline-flex min-h-12 items-center gap-2 text-[17px] font-medium underline decoration-1 underline-offset-[6px] transition-[text-decoration-color,text-underline-offset] duration-200 hover:underline-offset-[9px]";
