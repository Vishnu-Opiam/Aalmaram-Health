// The landing page's social preview: node scripts/home-og.mjs (a dev or production server must be running)
// usage: node scripts/home-og.mjs [http://localhost:3040]
import { chromium } from "playwright-core";
import sharp from "sharp";

const base = process.argv[2] ?? "http://localhost:3040";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
await page.route("**/*.js*", (route) => route.abort()); // or React puts the page back
await page.goto(base, { waitUntil: "load" });
// The page's own fonts, colours and artwork, rearranged for 1200x630.
await page.evaluate(() => {
  const art = (id, w, style) => `<img src="/home/${id}-${w}.webp" style="position:absolute;${style}">`;
  document.querySelector(".hp").innerHTML = `<div id="og" style="position:fixed;inset:0;z-index:99999;overflow:hidden;background:linear-gradient(#a9cdd6,#cfe3e3 45%,#eaf1ea 68%,#d6e6e2 68%,#a3c9c6)">
    ${art("cloud-1", 900, "left:560px;top:20px;width:520px")}
    ${art("far-shore", 1700, "left:420px;top:350px;width:840px;opacity:.8;mask-image:linear-gradient(90deg,transparent,#000 35%)")}
    ${art("hero-island", 1400, "left:440px;top:92px;width:800px")}
    <p class="hp-serif" style="position:absolute;left:64px;top:142px;font-size:76px;line-height:.98;letter-spacing:-.02em;color:#14352a">A thorough<br>health check,<br>inside a week<br>in Kerala.</p>
    <p style="position:absolute;left:66px;top:508px;font-size:34px;font-weight:500;color:#14352a">Aal Care</p></div>`;
});
await page.waitForFunction(() => [...document.querySelectorAll("#og img")].every((i) => i.complete && i.naturalWidth));
await page.evaluate(() => document.fonts.ready);
const png = await page.locator("#og").screenshot();
await sharp(png).resize(1200, 630).jpeg({ quality: 86, mozjpeg: true }).toFile("public/home/og.jpg");
await browser.close();
