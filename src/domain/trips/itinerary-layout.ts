import { PAGE, wrap, type Step } from "@/domain/billing/layout";

/**
 * The traveller's itinerary as A4 drawing steps (AC7.6), like the invoice
 * layout: pure, so it is tested without a PDF. Times, titles and places only:
 * no prices, notes or booking references.
 */
export type ItineraryForLayout = {
  brand: string;
  tripName: string;
  dates: string;
  days: { label: string; items: { time: string; title: string; place: string }[] }[];
  footer: string;
};

export function itineraryLayout(it: ItineraryForLayout): Step[][] {
  const pages: Step[][] = [[]];
  let page = pages[0];
  let y = PAGE.height - PAGE.margin;
  const text = (s: Omit<Extract<Step, { op: "text" }>, "op" | "y">) => page.push({ op: "text", y, ...s });
  const need = (h: number) => {
    if (y - h < PAGE.margin + 40) {
      page = [];
      pages.push(page);
      y = PAGE.height - PAGE.margin;
    }
  };

  text({ x: PAGE.margin, size: 10, grey: true, text: it.brand });
  y -= 26;
  text({ x: PAGE.margin, size: 20, bold: true, text: it.tripName });
  y -= 18;
  text({ x: PAGE.margin, size: 11, grey: true, text: it.dates });
  y -= 24;

  for (const day of it.days) {
    need(48);
    page.push({ op: "rule", y: y + 10 });
    text({ x: PAGE.margin, size: 12, bold: true, text: day.label });
    y -= 18;
    if (day.items.length === 0) {
      text({ x: PAGE.margin + 56, size: 10, grey: true, text: "Free day" });
      y -= 18;
      continue;
    }
    for (const item of day.items) {
      const lines = wrap(item.title, 70);
      need(14 * lines.length + 14);
      text({ x: PAGE.margin, size: 10, text: item.time });
      for (const line of lines) {
        text({ x: PAGE.margin + 56, size: 10, text: line });
        y -= 13;
      }
      if (item.place) {
        text({ x: PAGE.margin + 56, size: 9, grey: true, text: item.place });
        y -= 13;
      }
      y -= 5;
    }
    y -= 6;
  }

  pages.forEach((p, i) =>
    p.push({ op: "text", x: PAGE.margin, y: PAGE.margin - 10, size: 8, grey: true, text: `${it.footer} · page ${i + 1} of ${pages.length}` }),
  );
  return pages;
}
