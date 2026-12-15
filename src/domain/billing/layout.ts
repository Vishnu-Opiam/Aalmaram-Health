import type { InvoiceKind, InvoiceLineKind, PaymentScheduleKind } from "@prisma/client";

/**
 * Where everything sits on an A4 invoice (points, origin bottom-left), as
 * plain drawing steps. Pure, so the layout is snapshot-tested; the PDF
 * renderer only draws these steps. Standard fonts: no ₹, so INR is spelt out.
 */

export type InvoiceForLayout = {
  kind: InvoiceKind;
  number: string;
  issuedAt: string;
  dueAt: string;
  creditsNumber: string | null;
  tripName: string;
  company: { name: string; address: string; email: string };
  billTo: { name: string; lines: string[] };
  lines: {
    kind: InvoiceLineKind;
    description: string;
    quantity: number;
    unitCostLocal: string | null;
    costCurrency: string | null;
    unitAmountGbp: string;
    amountGbp: string;
  }[];
  rates: Record<string, string>;
  totalGbp: string;
  paidGbp: string;
  creditedGbp: string;
  outstandingGbp: string;
  schedule: { kind: PaymentScheduleKind; amountGbp: string; dueAt: string }[];
  howToPay: string;
};

export type Step =
  | { op: "text"; x: number; y: number; size: number; bold?: boolean; grey?: boolean; right?: boolean; text: string }
  | { op: "rule"; y: number };

export const PAGE = { width: 595, height: 842, margin: 48 };
const RIGHT = PAGE.width - PAGE.margin;

const money = (v: string) => `£${Number(v).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Breaks text into lines of at most `width` characters, on spaces. */
export function wrap(text: string, width: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(" ")) {
      if (line && (line + " " + word).length > width) {
        out.push(line);
        line = word;
      } else line = line ? `${line} ${word}` : word;
    }
    out.push(line);
  }
  return out;
}

/** Returns one array of steps per page. */
export function invoiceLayout(inv: InvoiceForLayout): Step[][] {
  const pages: Step[][] = [[]];
  let page = pages[0];
  let y = PAGE.height - PAGE.margin;
  const text = (s: Omit<Extract<Step, { op: "text" }>, "op" | "y">, at = y) => page.push({ op: "text", y: at, ...s });
  const need = (h: number) => {
    if (y - h < PAGE.margin + 40) {
      page = [];
      pages.push(page);
      y = PAGE.height - PAGE.margin;
    }
  };

  // Header: us on the left, the document on the right.
  text({ x: PAGE.margin, size: 16, bold: true, text: inv.company.name });
  text({ x: RIGHT, size: 18, bold: true, right: true, text: inv.kind === "INVOICE" ? "INVOICE" : "CREDIT NOTE" });
  y -= 18;
  const right = [`No. ${inv.number}`, `Issued ${inv.issuedAt}`, inv.kind === "INVOICE" ? `Due ${inv.dueAt}` : `Credits ${inv.creditsNumber ?? ""}`];
  const left = [...inv.company.address.split("\n"), inv.company.email];
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    if (left[i]) text({ x: PAGE.margin, size: 9, grey: true, text: left[i] });
    if (right[i]) text({ x: RIGHT, size: 10, right: true, text: right[i] });
    y -= 13;
  }

  y -= 14;
  text({ x: PAGE.margin, size: 9, grey: true, text: "BILL TO" });
  text({ x: 320, size: 9, grey: true, text: "TRIP" });
  y -= 14;
  text({ x: PAGE.margin, size: 11, bold: true, text: inv.billTo.name });
  text({ x: 320, size: 11, bold: true, text: inv.tripName });
  for (const l of inv.billTo.lines) {
    y -= 13;
    text({ x: PAGE.margin, size: 9, text: l });
  }

  // Lines.
  y -= 28;
  const header = () => {
    text({ x: PAGE.margin, size: 9, bold: true, text: "Description" });
    text({ x: 380, size: 9, bold: true, right: true, text: "Qty" });
    text({ x: 460, size: 9, bold: true, right: true, text: "Unit" });
    text({ x: RIGHT, size: 9, bold: true, right: true, text: "Amount" });
    y -= 6;
    page.push({ op: "rule", y });
    y -= 14;
  };
  header();
  for (const line of inv.lines) {
    const desc = wrap(line.description, 58);
    const note =
      line.unitCostLocal && line.costCurrency
        ? `Vendor's price ${line.costCurrency} ${Number(line.unitCostLocal).toLocaleString("en-GB", { minimumFractionDigits: 2 })} at ${inv.rates[line.costCurrency] ?? "?"} ${line.costCurrency} per £`
        : line.kind === "FEE"
          ? "Our fee"
          : line.kind === "ADJUSTMENT"
            ? null
            : "Vendor cost, at the price the vendor charges us";
    need(desc.length * 12 + (note ? 12 : 0) + 8);
    if (page.length === 0) header();
    text({ x: 380, size: 10, right: true, text: String(line.quantity) });
    text({ x: 460, size: 10, right: true, text: money(line.unitAmountGbp) });
    text({ x: RIGHT, size: 10, right: true, text: money(line.amountGbp) });
    for (const d of desc) {
      text({ x: PAGE.margin, size: 10, text: d });
      y -= 12;
    }
    if (note) {
      text({ x: PAGE.margin, size: 8, grey: true, text: note });
      y -= 12;
    }
    y -= 6;
  }

  // Totals.
  need(90);
  page.push({ op: "rule", y: y + 6 });
  y -= 10;
  const total = (label: string, value: string, bold = false) => {
    text({ x: 460, size: 10, bold, right: true, text: label });
    text({ x: RIGHT, size: 10, bold, right: true, text: value });
    y -= 15;
  };
  total(inv.kind === "INVOICE" ? "Total" : "Credit", money(inv.totalGbp), true);
  if (inv.kind === "INVOICE") {
    if (Number(inv.paidGbp) > 0) total("Paid", `-${money(inv.paidGbp)}`);
    if (Number(inv.creditedGbp) > 0) total("Credited", `-${money(inv.creditedGbp)}`);
    total(Number(inv.outstandingGbp) < 0 ? "Refund due" : "To pay", money(Math.abs(Number(inv.outstandingGbp)).toFixed(2)), true);
  }

  if (inv.kind === "INVOICE") {
    y -= 12;
    need(40 + inv.schedule.length * 14 + 60);
    text({ x: PAGE.margin, size: 9, grey: true, text: "WHEN TO PAY" });
    y -= 14;
    for (const s of inv.schedule) {
      text({ x: PAGE.margin, size: 10, text: `${s.kind === "DEPOSIT" ? "Deposit" : inv.schedule.length > 1 ? "Balance" : "Full amount"}: ${money(s.amountGbp)} by ${s.dueAt}` });
      y -= 14;
    }
    y -= 8;
    text({ x: PAGE.margin, size: 9, grey: true, text: "HOW TO PAY" });
    y -= 14;
    for (const l of wrap(inv.howToPay, 90)) {
      text({ x: PAGE.margin, size: 9, text: l });
      y -= 12;
    }
  }

  pages.forEach((p, i) =>
    p.push({ op: "text", x: PAGE.margin, y: PAGE.margin - 10, size: 8, grey: true, text: `${inv.number} · page ${i + 1} of ${pages.length}` }),
  );
  return pages;
}
