import { Newsreader } from "next/font/google";
import localFont from "next/font/local";

// One brand across the public site and the client portal: a narrow, sharp serif
// for the few big words and numerals, a plain sans for everything read. Both from
// Fontshare (ITF Free Font License, free for commercial use), self-hosted.
export const gambarino = localFont({
  src: "./(site)/fonts/gambarino-400.woff2",
  weight: "400",
  variable: "--font-site-serif",
  display: "swap",
});

export const generalSans = localFont({
  src: [
    { path: "./(site)/fonts/general-sans-400.woff2", weight: "400" },
    { path: "./(site)/fonts/general-sans-500.woff2", weight: "500" },
  ],
  variable: "--font-site-sans",
  display: "swap",
});

// The same sans for the landing page, not preloaded: on a phone it would compete with the
// headline's font for the first second of bandwidth. The size-matched fallback holds the layout.
export const generalSansLazy = localFont({
  src: [
    { path: "./(site)/fonts/general-sans-400.woff2", weight: "400" },
    { path: "./(site)/fonts/general-sans-500.woff2", weight: "500" },
  ],
  variable: "--font-site-sans",
  display: "swap",
  preload: false,
});

// The homepage's storytelling serif (docs/website/landing/01 §4): an optical-size axis,
// delicate at display sizes and sturdy small, with a true italic for the times of day.
export const newsreader = Newsreader({
  subsets: ["latin"],
  axes: ["opsz"],
  style: ["normal", "italic"],
  variable: "--font-landing-serif",
  display: "swap",
});
