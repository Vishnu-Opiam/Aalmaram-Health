import type { Metadata } from "next";
import { gambarino, generalSansLazy } from "@/app/fonts";
import { BanyanMark } from "@/components/site/banyan-mark";
import { Art } from "@/components/site/home/art";
import { Copy } from "@/components/site/home/sections";
import { MAIN } from "@/content/site/main";
import "../home.css";

export const metadata: Metadata = { title: { absolute: "Thank you | Aal Care" }, robots: { index: false } };

/** Where the landing page's form ends. */
export default function ThankYouPage() {
  const { thanks, call, hero } = MAIN;
  return (
    <div className={`hp hp-thanks ${gambarino.variable} ${generalSansLazy.variable}`}>
      <main className="hp-wrap">
        <div>
          <a href="/" className="hp-brand"><BanyanMark />Aal Care</a>
          <h1>{thanks.title}</h1>
          <p className="hp-lead">{thanks.lead}</p>
          <h2>{call.nextTitle}</h2>
          <ol>
            {call.next.map((step) => (
              <li key={step}><Copy text={step} /></li>
            ))}
          </ol>
          <p className="hp-actions">
            <a href="/" className="hp-link">{thanks.back}</a>
            <a href="/experience" className="hp-link">{hero.experienceAfter}</a>
          </p>
        </div>
        <Art id="hero-island" sizes="(min-width: 64rem) 50vw, 100vw" />
      </main>
    </div>
  );
}
