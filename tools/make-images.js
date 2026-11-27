// Draws the app icons and the link preview (og-image.png) from the logo and the app's own fonts.
//   node tools/make-images.js        (needs Playwright with Chromium, like tools/test/smoke.js)
// After running: bump the ?v= of og-image.png in index.html, and run tools/bump-version.py.
const { chromium } = require("playwright");
const path = require("path");
const ROOT = path.resolve(__dirname, "..");
const font = n => "data:font/woff2;base64," + require("fs").readFileSync(path.join(ROOT, "fonts", n + ".woff2")).toString("base64");
const BG = "#34e5eb", INK = "#03363a";

// The coin pin, 64 wide × 90 tall in its own units (x 28–92, y 18–108).
const PIN = () => `<path d="M60 108 C60 108 28 76 28 50 A32 32 0 0 1 92 50 C92 76 60 108 60 108 Z M39 50 A21 21 0 1 0 81 50 A21 21 0 1 0 39 50" fill-rule="evenodd"/>
<g fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round" transform="translate(60 50) scale(0.9) translate(-60 -50)"><path d="M69.66 40.9 C67.24 38.1 64.03 37.4 60 37.4 C54.37 37.4 50.34 39.92 50.34 43.7 C50.34 47.9 55.17 49.02 60 50 C64.83 50.98 69.66 52.1 69.66 56.3 C69.66 60.08 65.64 62.6 60 62.6 C55.98 62.6 52.76 61.9 50.34 59.1" stroke-width="7"/><path d="M56.2 24.4 V75.6 M63.8 24.4 V75.6" stroke-width="4.5"/></g>`;
const pinSvg = h => `<svg viewBox="28 18 64 90" style="height:${h}px;fill:${INK};display:block;overflow:visible">${PIN()}</svg>`;

// Icon: the pin fills `share` of the height. The pin fits in a circle as wide as it is tall, so for
// maskable icons anything up to 0.8 stays inside the safe zone that launchers never cut off.
const icon = (size, share) => `<div style="width:${size}px;height:${size}px;background:${BG};display:grid;place-items:center">
  <div style="transform:translateY(${size * share * 0.01}px)">${pinSvg(Math.round(size * share))}</div></div>`;

const fonts = `@font-face{font-family:J;src:url(${font("plus-jakarta-sans")});font-weight:500 700}
@font-face{font-family:F;src:url(${font("figtree")});font-weight:400 600}
@font-face{font-family:M;src:url(${font("jetbrains-mono-500")});font-weight:500}`;

const line = (from, to, amt) => `<div class="pay"><span><b>${from}</b> <i>→</i> <b>${to}</b></span><span class="num">€ ${amt}</span></div>`;
const og = `<style>${fonts}
body{margin:0} .og{width:1200px;height:630px;background:${BG};display:flex;align-items:center;font-family:F;color:${INK};box-sizing:border-box;padding:0 80px 0 70px;gap:64px}
.name{font:700 112px/1 J;letter-spacing:-.02em} .tag{font:italic 500 40px/1.2 F;margin:14px 0 40px 4px;opacity:.85}
.pay{display:flex;justify-content:space-between;align-items:center;background:#fff;border-radius:18px;padding:20px 28px;font-size:36px;margin-top:16px;box-shadow:0 2px 0 rgba(3,54,58,.12)}
.pay b{font-weight:600} .pay i{font-style:normal;opacity:.6;margin:0 4px} .num{font:500 36px M;letter-spacing:.02em}
.right{flex:1;min-width:0}</style>
<div class="og"><div style="flex:none">${pinSvg(470)}</div>
<div class="right"><div class="name">MoneTrip</div><div class="tag">Freunde &amp; Moneten</div>
${line("Markus", "Joe", "42,50")}${line("Alice", "Sophia", "18,20")}</div></div>`;

(async () => {
  const b = await chromium.launch();
  const shot = async (file, html, w, hgt) => {
    const p = await b.newPage({ viewport: { width: w, height: hgt } });
    await p.setContent(`<body style="margin:0">${html}</body>`); await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(ROOT, file) }); await p.close(); console.log("wrote", file);
  };
  for (const s of [192, 512]) {
    await shot(`icon-${s}.png`, icon(s, 0.8), s, s);            // shown uncut (desktop, some launchers)
    await shot(`icon-maskable-${s}.png`, icon(s, 0.72), s, s);  // Android home screen, cut to a circle/squircle
  }
  await shot("apple-touch-icon.png", icon(180, 0.74), 180, 180); // iPhone home screen (rounded corners only)
  await shot("og-image.png", og, 1200, 630);
  await b.close();
})();
