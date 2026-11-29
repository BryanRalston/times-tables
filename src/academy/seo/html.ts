import { describeCoins, WORKSHEETS, type CoinCounts, type StaticItem, type StaticSheet } from "./catalog";
import { SEO_LOCALES, STORY_SHELF_COPY, type SeoLocale } from "./copy";
import { withVisitorCounter } from "./counter";
import { landingPages, relativeHref, sheetIndexPages, sheetPages, storyShelfPages, withLocale, type SeoPage } from "./landings";
import { privacyCopy } from "./privacy-copy";

export const CANONICAL_ORIGIN = "https://squisheeacademy.com";

export const HOME_TITLE = "Free learning games for kids Pre-K to grade 6 | Squishee Academy";
export const HOME_DESCRIPTION =
  "Free learning games for kids Pre-K to grade 6. Play in 7 languages: English, Español, Português, Français, 中文, हिन्दी, العربية. No ads, no accounts.";

/** One URL serves every language. These tell crawlers which languages that page is for. */
export const HOME_HREFLANGS = ["x-default", "en", "es", "pt-BR", "fr", "zh-Hans", "hi", "ar"] as const;

/** Stable path in the domain build. Crawlers fetch this file directly. */
export const SHARE_IMAGE_PATH = "/og/squishee-academy.png";
export const SHARE_IMAGE_WIDTH = 1200;
export const SHARE_IMAGE_HEIGHT = 630;
export const SHARE_IMAGE_ALT = "Squishee Academy. Free learning games for Pre-K to grade 6.";

export function shareImageUrl(): string {
  return `${CANONICAL_ORIGIN}${SHARE_IMAGE_PATH}`;
}

export interface SeoFile {
  path: string;
  body: string;
}

/** The domain build counts page views. The math app and the subpath build do not. */
export interface AcademySeoOptions {
  visitorCounter?: boolean;
}

export function canonicalUrl(path: string): string {
  const clean = path.replace(/^\/+|\/+$/g, "");
  return clean ? `${CANONICAL_ORIGIN}/${clean}/` : `${CANONICAL_ORIGIN}/`;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function iconLinks(): string {
  return `  <link rel="icon" href="/favicon.ico" sizes="any" />
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
  <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16.png" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />`;
}

export function socialMeta(opts: { title: string; description: string; url: string }): string {
  const title = escapeHtml(opts.title);
  const description = escapeHtml(opts.description);
  const alt = escapeHtml(SHARE_IMAGE_ALT);
  const image = shareImageUrl();
  return `  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:url" content="${opts.url}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Squishee Academy" />
  <meta property="og:image" content="${image}" />
  <meta property="og:image:width" content="${SHARE_IMAGE_WIDTH}" />
  <meta property="og:image:height" content="${SHARE_IMAGE_HEIGHT}" />
  <meta property="og:image:alt" content="${alt}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="${image}" />
  <meta name="twitter:image:alt" content="${alt}" />`;
}

function metaContent(html: string, name: string): string | null {
  const re = new RegExp(
    `<meta[^>]*name="${name}"[^>]*content="([^"]*)"[^>]*>|<meta[^>]*content="([^"]*)"[^>]*name="${name}"[^>]*>`,
    "i",
  );
  const match = html.match(re);
  return match?.[1] ?? match?.[2] ?? null;
}

/** Open Graph and Twitter tags for a domain HTML document that does not have them yet. */
export function withOpenGraph(html: string): string {
  if (html.includes('property="og:title"')) return html;
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? HOME_TITLE;
  const description = metaContent(html, "description") ?? HOME_DESCRIPTION;
  const canonical = html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/i)?.[1];
  const url = canonical ?? canonicalUrl("");
  const canonicalTag = canonical ? "" : `  <link rel="canonical" href="${url}" />\n`;
  return html.replace("</head>", `${canonicalTag}${socialMeta({ title, description, url })}\n  </head>`);
}

/** Landing pages sit at different depths, so the face URL is relative to the page. */
function localeFace(lang: string, depth: number): string {
  const prefix = "../".repeat(depth);
  switch (lang) {
    case "zh-Hans":
      return `@font-face{font-family:"Noto Sans SC";src:url("${prefix}fonts/NotoSansSC-subset.woff2") format("woff2");font-weight:400 700;font-display:swap;}html[lang="zh-Hans"] body,html[lang="zh-Hans"] h1,html[lang="zh-Hans"] h2,html[lang="zh-Hans"] .brand{font-family:"Noto Sans SC",Nunito,"Trebuchet MS",sans-serif;}`;
    case "hi":
      return `@font-face{font-family:"Noto Sans Devanagari";src:url("${prefix}fonts/NotoSansDevanagari-subset.woff2") format("woff2");font-weight:400 700;font-display:swap;}html[lang="hi"] body,html[lang="hi"] h1,html[lang="hi"] h2,html[lang="hi"] .brand{font-family:"Noto Sans Devanagari",Nunito,"Trebuchet MS",sans-serif;}`;
    case "ar":
      return `@font-face{font-family:"Noto Sans Arabic";src:url("${prefix}fonts/NotoSansArabic-subset.woff2") format("woff2");font-weight:400 700;font-display:swap;}html[lang="ar"] body,html[lang="ar"] h1,html[lang="ar"] h2,html[lang="ar"] .brand{font-family:"Noto Sans Arabic",Nunito,"Trebuchet MS",sans-serif;}`;
    default:
      return "";
  }
}

const PAGE_STYLE = `
:root { color-scheme: light; }
* { box-sizing: border-box; }
body {
  margin: 0;
  color: #3c2448;
  background: linear-gradient(180deg, #fff1f7, #f3fbf8 280px);
  font: 700 18px/1.45 Nunito, "Trebuchet MS", sans-serif;
}
main { width: min(760px, calc(100% - 32px)); margin: 0 auto; padding: 22px 0 48px; }
a { color: #0b7a6f; }
h1, h2 { font-family: Fredoka, Nunito, "Trebuchet MS", sans-serif; letter-spacing: -0.02em; line-height: 1.15; }
h1 { font-size: 34px; margin: 8px 0; }
.brand { font-family: Fredoka, Nunito, "Trebuchet MS", sans-serif; font-size: 22px; text-decoration: none; }
.brand b { color: #ff4b93; }
.brand i { color: #12988a; font-style: normal; }
.lede, .fine { color: #5c4566; }
.name { margin: 16px 0; }
ol.problems { padding-left: 1.4em; }
ol.problems li { margin: 14px 0; break-inside: avoid; }
.blank { display: inline-block; min-width: 7em; border-bottom: 2px solid #3c2448; }
.clock { width: 160px; height: 160px; display: block; }
.clock text { font: 700 16px Nunito, sans-serif; fill: #3c2448; }
.pile { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0 0 8px; }
.pile svg { display: block; flex: 0 0 auto; }
.pile .bill { width: 72px; height: 40px; }
.pile .coin { height: 40px; width: auto; }
.pile text { font: 700 12px Nunito, sans-serif; fill: #3c2448; }
.pile .bill text { font-size: 16px; fill: #217a45; }
.skill { margin: 0 0 6px; font-size: 16px; color: #e21870; font-family: Fredoka, Nunito, "Trebuchet MS", sans-serif; }
ol.problems.has-groups {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px 18px;
  padding-left: 0;
  list-style: none;
  counter-reset: item;
}
ol.problems.has-groups > li {
  margin: 0;
  break-inside: avoid;
  counter-increment: item;
}
ol.problems.has-groups > li::before { content: counter(item) ". "; }
ol.problems.has-groups > li p { display: inline; margin: 0; }
ol.problems.has-groups > li.skill-head {
  grid-column: 1 / -1;
  counter-increment: none;
  margin: 12px 0 0;
  font-size: 15px;
  color: #e21870;
  font-family: Fredoka, Nunito, "Trebuchet MS", sans-serif;
}
ol.problems.has-groups > li.skill-head:first-child { margin-top: 0; }
ol.problems.has-groups > li.skill-head::before { content: none; }
ol.problems.has-groups > li.wide { grid-column: 1 / -1; }
ol.problems.has-groups > li:not(.wide):not(.skill-head) { white-space: nowrap; }
ol.problems.has-groups .blank { min-width: 3.25em; }
@media (min-width: 700px) {
  ol.problems.has-groups { grid-template-columns: 1fr 1fr 1fr; }
}
@media (max-width: 520px) {
  ol.problems.has-groups { gap: 8px 10px; }
  ol.problems.has-groups .blank { min-width: 2.5em; }
  ol.problems.has-groups > li.wide { font-size: 15px; }
  ol.problems.has-groups > li.wide .blank { min-width: 1.8em; }
}
.key { margin-top: 28px; }
.key ol { columns: 2; }
.play { margin-top: 22px; }
.play a, .play button, .links a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 48px;
  margin: 6px 10px 0 0;
  background: #e21870;
  color: white;
  text-decoration: none;
  border: 0;
  font: inherit;
  cursor: pointer;
  border-radius: 999px;
  padding: 12px 18px;
  box-shadow: 0 4px 0 #b01058;
}
.play a.quiet, .play button.quiet, .links a.quiet { background: white; color: #0b7a6f; box-shadow: 0 4px 0 #f3d4e4; }
.play-hero { margin: 16px 0 20px; }
.play-hero a {
  width: 100%;
  min-height: 64px;
  margin: 0;
  font-size: 24px;
  padding: 16px 22px;
}
.cta-pair { display: flex; flex-wrap: wrap; gap: 10px; margin: 16px 0 8px; }
.cta-pair a, .cta-pair button { flex: 1 1 140px; margin: 0; min-height: 56px; }
@media (min-width: 700px) {
  .play-hero a { width: auto; min-width: 280px; }
}
.cards { display: grid; gap: 12px; }
.cards a.card {
  display: block;
  background: white;
  color: inherit;
  text-decoration: none;
  border-radius: 22px;
  padding: 16px;
  box-shadow: 0 10px 24px -18px rgb(60 36 72 / 0.55);
}
.cards small { display: block; color: #5c4566; font-size: 15px; margin-top: 4px; }
.prose p { margin: 0 0 14px; }
.prose .kicker {
  margin: 12px 0 0;
  font-family: Fredoka, Nunito, "Trebuchet MS", sans-serif;
  font-size: 15px;
  color: #e21870;
}
.prose h1 { font-size: 44px; }
.shot { width: min(100%, 480px); height: auto; border-radius: 22px; display: block; margin: 12px 0; background: #fff; }
.note, .standards { color: #5c4566; }
.langs { display: flex; flex-wrap: wrap; gap: 4px 6px; margin-top: 16px; }
.langs a { display: inline-flex; align-items: center; justify-content: center; min-width: 44px; min-height: 44px; padding: 0 8px; border-radius: 12px; }
html[dir="rtl"] body { text-align: right; }
html[dir="rtl"] .play a, html[dir="rtl"] .links a { margin: 6px 0 0 10px; }
.promise { display: grid; gap: 10px; margin: 8px 0 18px; }
.promise p {
  margin: 0;
  padding: 16px;
  background: #fff;
  border-radius: 20px;
  box-shadow: 0 4px 0 #f3d4e4;
}
.contact { background: #fff; border-radius: 22px; padding: 14px 16px; box-shadow: 0 4px 0 #f3d4e4; }
@media print {
  @page { size: letter; margin: 0.45in 0.5in; }
  body { background: white !important; }
  main { width: auto; max-width: none; margin: 0; padding: 0; }
  .noprint,
  .shot,
  .langs,
  nav.links,
  .standards,
  .note { display: none !important; }
  a { color: inherit; text-decoration: none; }
  .promise p { box-shadow: none; background: white; }
  h1 { font-size: 22px; margin: 0 0 2px; }
  h2 { font-size: 13px; margin: 8px 0 4px; }
  .lede { font-size: 11px; margin: 0 0 6px; }
  .name { margin: 4px 0 8px; font-size: 13px; }
  ol.problems { padding-left: 2em; margin: 0; }
  ol.problems li { margin: 5px 0; }
  .skill, ol.problems.has-groups > li.skill-head { margin: 8px 0 0; font-size: 11px; }
  ol.problems.has-groups { gap: 5px 14px; grid-template-columns: 1fr 1fr 1fr; }
  ol.problems.has-groups > li.skill-head:first-child { margin-top: 0; }
  .blank { min-width: 5em; }
  .key { break-before: page; margin-top: 0; }
  .key ol { columns: 3; font-size: 10px; margin: 0; column-gap: 16px; }
  .key li { break-inside: avoid; }
  .pile { margin: 0 0 1px; gap: 3px; }
  .pile .bill { width: 48px; height: 26px; }
  .pile .coin { height: 26px; }
  ol.problems.has-piles { padding-left: 2em; }
  ol.problems.has-piles li { margin: 4px 0; }
  ol.problems.has-piles li p { margin: 0; }
  /* Clock faces: 3-across so all clocks fit on page 1; the answer key is page 2. */
  ol.problems.has-clocks {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px 10px;
    padding-left: 0;
    list-style: none;
    counter-reset: item;
  }
  ol.problems.has-clocks li {
    margin: 0;
    text-align: center;
    break-inside: avoid;
    counter-increment: item;
  }
  ol.problems.has-clocks li p { margin: 2px 0 0; font-size: 11px; }
  ol.problems.has-clocks li p::before { content: counter(item) ". "; }
  ol.problems.has-clocks .clock { width: 1.35in; height: 1.35in; margin: 0 auto; }
  ol.problems.has-clocks .clock text { font-size: 13px; }
}
`;

function clockSvg(hours: number, minutes: number): string {
  const minuteDeg = minutes * 6;
  const hourDeg = (hours % 12) * 30 + minutes * 0.5;
  const point = (deg: number, len: number) => {
    const rad = (deg * Math.PI) / 180;
    return { x: (100 + Math.sin(rad) * len).toFixed(1), y: (100 - Math.cos(rad) * len).toFixed(1) };
  };
  const hour = point(hourDeg, 46);
  const minute = point(minuteDeg, 68);
  const numerals = Array.from({ length: 12 }, (_, i) => {
    const n = i + 1;
    const spot = point(n * 30, 78);
    return `<text x="${spot.x}" y="${spot.y}" text-anchor="middle" dominant-baseline="central">${n}</text>`;
  }).join("");
  return `<svg class="clock" viewBox="0 0 200 200" role="img" aria-label="Analog clock"><circle cx="100" cy="100" r="92" fill="#fffdfb" stroke="#f7b7d2" stroke-width="8"/>${numerals}<line x1="100" y1="100" x2="${hour.x}" y2="${hour.y}" stroke="#3c2448" stroke-width="8" stroke-linecap="round"/><line x1="100" y1="100" x2="${minute.x}" y2="${minute.y}" stroke="#ff4b93" stroke-width="6" stroke-linecap="round"/><circle cx="100" cy="100" r="6" fill="#3c2448"/></svg>`;
}

const COIN_LOOK: Record<Exclude<keyof CoinCounts, "dollar">, { r: number; fill: string; edge: string; mark: string; box: number }> = {
  penny: { r: 18, fill: "#e39a6a", edge: "#a85b32", mark: "1", box: 40 },
  nickel: { r: 22, fill: "#d7e0e8", edge: "#7e93a4", mark: "5", box: 48 },
  dime: { r: 14, fill: "#f4f7fb", edge: "#8ea6b8", mark: "10", box: 36 },
  quarter: { r: 26, fill: "#eef3f8", edge: "#6e8496", mark: "25", box: 56 },
};

function pileHtml(pile: CoinCounts): string {
  const faces: string[] = [];
  const order: (keyof CoinCounts)[] = ["dollar", "quarter", "dime", "nickel", "penny"];
  for (const kind of order) {
    const n = pile[kind] ?? 0;
    for (let i = 0; i < n; i++) {
      if (kind === "dollar") {
        faces.push(
          `<svg class="bill" viewBox="0 0 86 48" aria-hidden="true"><rect x="2" y="2" width="82" height="44" rx="8" fill="#c8f0d4" stroke="#217a45" stroke-width="3"/><text x="43" y="31" text-anchor="middle">$1</text></svg>`,
        );
        continue;
      }
      const look = COIN_LOOK[kind];
      const mid = look.box / 2;
      faces.push(
        `<svg class="coin" viewBox="0 0 ${look.box} ${look.box}" aria-hidden="true"><circle cx="${mid}" cy="${mid}" r="${look.r}" fill="${look.fill}" stroke="${look.edge}" stroke-width="3"/><text x="${mid}" y="${mid + 5}" text-anchor="middle">${look.mark}</text></svg>`,
      );
    }
  }
  if (faces.length === 0) return "";
  return `<div class="pile" role="img" aria-label="${escapeHtml(describeCoins(pile))}">${faces.join("")}</div>`;
}

function problemHtml(item: StaticItem): string {
  const art = item.clock ? clockSvg(item.clock.hours, item.clock.minutes) : item.pile ? pileHtml(item.pile) : "";
  const wide = item.prompt.length > 28 ? ' class="wide"' : "";
  const row = `<li${wide}>${art}<p>${escapeHtml(item.prompt)} <span class="blank"></span></p></li>`;
  if (!item.heading) return row;
  return `<li class="skill-head">${escapeHtml(item.heading)}</li>${row}`;
}

function answerHtml(item: StaticItem): string {
  const text = item.clock || item.pile || item.changeFromDollar != null ? item.answer : `${item.prompt} ${item.answer}`;
  return `<li>${escapeHtml(text)}</li>`;
}

function hreflangLinks(alternates: { hreflang: string; path: string }[]): string {
  return alternates
    .map((row) => `  <link rel="alternate" hreflang="${row.hreflang}" href="${canonicalUrl(row.path)}" />`)
    .join("\n");
}

function jsonLdScript(data: unknown): string {
  const json = JSON.stringify(data).replaceAll("<", "\\u003c");
  return `<script type="application/ld+json">${json}</script>`;
}

function learningJsonLd(page: SeoPage): string {
  const url = canonicalUrl(page.path);
  const learning: Record<string, unknown> = {
    "@type": ["LearningResource", "EducationalApplication"],
    name: page.h1,
    description: page.description,
    url,
    inLanguage: page.locale.hreflang,
    isAccessibleForFree: true,
    learningResourceType: page.kind === "sheet" || page.kind === "sheet-index" ? "Worksheet" : page.kind === "stories" ? "Story" : "Game",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    provider: { "@type": "Organization", name: "Squishee Academy", url: `${CANONICAL_ORIGIN}/` },
  };
  if (page.gradesLabel) learning.educationalLevel = page.gradesLabel;
  if (page.ageRange) learning.typicalAgeRange = page.ageRange;
  if (page.codes.length > 0) learning.teaches = page.codes;
  return jsonLdScript({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: "Squishee Academy",
        url: `${CANONICAL_ORIGIN}/`,
        description: HOME_DESCRIPTION,
        inLanguage: ["en", "es", "pt-BR", "fr", "zh-Hans", "hi", "ar"],
      },
      learning,
    ],
  });
}

function documentPage(opts: {
  title: string;
  description: string;
  path: string;
  depth: number;
  body: string;
  lang?: string;
  dir?: "ltr" | "rtl";
  alternates?: { hreflang: string; path: string }[];
  jsonLd?: string;
  visitorCounter?: boolean;
}): string {
  const canonical = canonicalUrl(opts.path);
  const home = `${"../".repeat(opts.depth)}#/`;
  const lang = opts.lang ?? "en";
  const dir = opts.dir === "rtl" ? ' dir="rtl"' : "";
  const alternates = opts.alternates?.length ? `${hreflangLinks(opts.alternates)}\n` : "";
  const jsonLd = opts.jsonLd ? `${opts.jsonLd}\n` : "";
  const html = `<!DOCTYPE html>
<html lang="${lang}"${dir}>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(opts.title)}</title>
  <meta name="description" content="${escapeHtml(opts.description)}" />
  <link rel="canonical" href="${canonical}" />
${alternates}${socialMeta({ title: opts.title, description: opts.description, url: canonical })}
  <meta name="theme-color" content="#fff1f7" />
${iconLinks()}
  <style>${PAGE_STYLE}${localeFace(lang, opts.depth)}</style>
${jsonLd}</head>
<body>
  <main>
    <p class="noprint"><a class="brand" href="${home}"><b>Squishee</b> <i>Academy</i></a></p>
    ${opts.body}
  </main>
</body>
</html>
`;
  return opts.visitorCounter ? withVisitorCounter(html) : html;
}

function playBanner(page: SeoPage, className: string): string {
  return `<p class="${className}"><a href="${page.playHref}">${escapeHtml(page.ui.play)}</a></p>`;
}

function sheetActions(page: SeoPage): string {
  return `<p class="play cta-pair noprint"><button type="button" onclick="window.print()">${escapeHtml(page.ui.printThis)}</button> <a href="${page.playHref}">${escapeHtml(page.ui.playIt)}</a></p>`;
}

function crawlableExtras(page: SeoPage, opts: { play?: boolean } = {}): string {
  const showPlay = opts.play !== false;
  const codes = page.codes.length
    ? `<p class="standards">${escapeHtml(page.ui.standards)}: ${escapeHtml(page.codes.join(", "))}</p>`
    : "";
  const related = page.related
    .map((link) => `<a href="${link.href}">${escapeHtml(link.label)}</a>`)
    .join(" ");
  const langs = page.alternates
    .filter((row) => row.hreflang !== "x-default")
    .map((row) => `<a href="${relativeHref(page.path, row.path)}" hreflang="${row.hreflang}" lang="${row.hreflang}">${row.hreflang}</a>`)
    .join(" ");
  const play = showPlay ? playBanner(page, "play noprint") : "";
  return `${codes}
      <p class="note">${escapeHtml(page.ui.note)}</p>
      ${play}
      <img class="shot" src="${page.shot}" width="480" height="720" alt="${escapeHtml(page.shotAlt)}" onerror="this.remove()" />
      <nav class="links" aria-label="${escapeHtml(page.ui.related)}">${related}</nav>
      <nav class="langs" aria-label="${escapeHtml(page.ui.languages)}">${langs}</nav>
      <p class="play noprint"><a class="quiet" href="${page.worksheetsHref}">${escapeHtml(page.ui.allSheets)}</a> <a class="quiet" href="${page.privacyHref}">${escapeHtml(page.ui.privacy)}</a></p>`;
}

function renderSeoPage(page: SeoPage, body: string, options?: AcademySeoOptions): string {
  return documentPage({
    title: page.title,
    description: page.description,
    path: page.path,
    depth: page.path.split("/").filter(Boolean).length,
    body,
    lang: page.locale.htmlLang,
    dir: page.locale.dir,
    alternates: page.alternates,
    jsonLd: learningJsonLd(page),
    visitorCounter: options?.visitorCounter,
  });
}

const PRACTICE_SLUGS = [
  "times-tables",
  "add-subtract",
  "telling-time",
  "money",
  "sight-words",
  "spelling",
  "counting",
  "place-value",
  "shapes",
  "fractions",
  "measurement",
  "phonics",
  "word-problems",
  "missing-numbers",
  "data",
] as const;

const PRACTICE_LABELS: Record<(typeof PRACTICE_SLUGS)[number], string> = {
  "times-tables": "Times tables",
  "add-subtract": "Add and subtract",
  "telling-time": "Telling time",
  money: "Money",
  "sight-words": "Sight words",
  spelling: "Spelling",
  counting: "Counting",
  "place-value": "Place value",
  shapes: "Shapes",
  fractions: "Fractions",
  measurement: "Measurement",
  phonics: "Phonics",
  "word-problems": "Word problems",
  "missing-numbers": "Missing numbers",
  data: "Data",
};

function sheetBody(page: SeoPage): string {
  const sheet = page.sheet;
  if (!page.sheet) throw new Error(page.path);
  const problems = sheet!.items.map(problemHtml).join("");
  const answers = sheet!.items.map(answerHtml).join("");
  const problemClass = sheet!.items.some((item) => item.clock)
    ? "problems has-clocks"
    : sheet!.items.some((item) => item.pile)
      ? "problems has-piles"
      : sheet!.items.some((item) => item.heading)
        ? "problems has-groups"
        : "problems";
  return `<article>
      <h1>${escapeHtml(page.h1)}</h1>
      <p class="lede">${escapeHtml(page.lede)}</p>
      ${sheetActions(page)}
      <p class="name">Name _______________________ &nbsp;&nbsp; Date ____________</p>
      <ol class="${problemClass}">${problems}</ol>
      <section class="key">
        <h2>${escapeHtml(page.ui.answerKey)}</h2>
        <ol>${answers}</ol>
      </section>
      ${crawlableExtras(page)}
    </article>`;
}

export function worksheetHtml(sheet: StaticSheet, options?: AcademySeoOptions): string {
  const page = sheetPages().find((row) => row.locale.id === "en" && row.sheet?.slug === sheet.slug);
  if (!page) throw new Error(sheet.slug);
  return renderSeoPage(page, sheetBody(page), options);
}

export function worksheetIndexHtml(options?: AcademySeoOptions): string {
  const page = sheetIndexPages().find((row) => row.locale.id === "en");
  if (!page) throw new Error("worksheet index");
  const cards = WORKSHEETS.map(
    (sheet) =>
      `<a class="card" href="${sheet.slug}/"><strong>${escapeHtml(sheet.h1)}</strong><small>${escapeHtml(sheet.description)}</small></a>`,
  ).join("");
  const practice = PRACTICE_SLUGS.map((slug) => `<a href="${slug}/">${PRACTICE_LABELS[slug]}</a>`).join(" · ");
  return renderSeoPage(
    page,
    `<h1>${escapeHtml(page.h1)}</h1>
      <p class="lede">${escapeHtml(page.lede)}</p>
      <div class="cards">${cards}</div>
      <p class="fine">Shuffle a new set in the app: ${practice}.</p>
      ${crawlableExtras(page)}`,
    options,
  );
}

function landingBody(page: SeoPage): string {
  return `<article>
      <h1>${escapeHtml(page.h1)}</h1>
      <p class="lede">${escapeHtml(page.lede)}</p>
      ${playBanner(page, "play play-hero noprint")}
      ${crawlableExtras(page, { play: false })}
    </article>`;
}

/** The storybook shelf: every book title in the page's language, so search can read them. */
function storyShelfBody(page: SeoPage): string {
  const books = (page.books ?? [])
    .map((book) => `<li><strong>${escapeHtml(book.title)}</strong> <small>${escapeHtml(book.grade)} · ${book.pages} ${escapeHtml(STORY_SHELF_COPY[page.locale.id].pages)}</small></li>`)
    .join("");
  return `<article>
      <h1>${escapeHtml(page.h1)}</h1>
      <p class="lede">${escapeHtml(page.lede)}</p>
      <ul class="books">${books}</ul>
      ${crawlableExtras(page)}
    </article>`;
}

function privacyPath(locale: SeoLocale): string {
  return withLocale(locale.prefix, "privacy");
}

function privacyAlternates(): { hreflang: string; path: string }[] {
  return [
    ...SEO_LOCALES.map((locale) => ({ hreflang: locale.hreflang, path: privacyPath(locale) })),
    { hreflang: "x-default", path: "privacy" },
  ];
}

function privacyDocument(locale: SeoLocale, options?: AcademySeoOptions): string {
  const copy = privacyCopy(locale.id);
  const path = privacyPath(locale);
  const depth = path.split("/").filter(Boolean).length;
  const home = `${"../".repeat(depth)}#/`;
  const sheets = relativeHref(path, withLocale(locale.prefix, "worksheets"));
  const paragraphs = copy.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("\n      ");
  return documentPage({
    title: copy.title,
    description: copy.description,
    path,
    depth,
    lang: locale.htmlLang,
    dir: locale.dir,
    alternates: privacyAlternates(),
    visitorCounter: options?.visitorCounter,
    body: `<article class="prose">
      <p class="kicker">${escapeHtml(copy.kicker)}</p>
      <h1>${escapeHtml(copy.h1)}</h1>
      <div class="promise">
      ${paragraphs}
      </div>
      <p class="contact"><strong>${escapeHtml(copy.contact)}</strong> <a href="mailto:hello@squisheeacademy.com">hello@squisheeacademy.com</a></p>
      <p class="play noprint"><a href="${home}">${escapeHtml(copy.back)}</a> <a class="quiet" href="${sheets}">${escapeHtml(copy.sheets)}</a></p>
    </article>`,
  });
}

export function privacyHtml(options?: AcademySeoOptions): string {
  const english = SEO_LOCALES.find((locale) => locale.id === "en");
  if (!english) throw new Error("privacy");
  return privacyDocument(english, options);
}

interface SitemapNode {
  path: string;
  alternates: { hreflang: string; path: string }[];
}

function sitemapNode(path: string, alternates?: { hreflang: string; path: string }[]): SitemapNode {
  return {
    path,
    alternates: alternates ?? [
      { hreflang: "en", path },
      { hreflang: "x-default", path },
    ],
  };
}

export function sitemapNodes(): SitemapNode[] {
  const pages = [...landingPages(), ...sheetPages(), ...sheetIndexPages(), ...storyShelfPages()];
  const seen = new Set<string>();
  const nodes: SitemapNode[] = [
    sitemapNode(
      "",
      HOME_HREFLANGS.map((hreflang) => ({ hreflang, path: "" })),
    ),
    ...SEO_LOCALES.map((locale) => ({ path: privacyPath(locale), alternates: privacyAlternates() })),
    ...PRACTICE_SLUGS.map((slug) => sitemapNode(`worksheets/${slug}`)),
  ];
  for (const page of pages) {
    if (seen.has(page.path)) continue;
    seen.add(page.path);
    nodes.push({ path: page.path, alternates: page.alternates });
  }
  return nodes;
}

export function sitemapXml(): string {
  const urls = sitemapNodes()
    .map((node) => {
      const links = node.alternates
        .map((row) => `    <xhtml:link rel="alternate" hreflang="${row.hreflang}" href="${canonicalUrl(row.path)}" />`)
        .join("\n");
      return `  <url>\n    <loc>${canonicalUrl(node.path)}</loc>\n${links}\n  </url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
}

export function robotsTxt(): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${CANONICAL_ORIGIN}/sitemap.xml\n`;
}

export function academySeoFiles(options: AcademySeoOptions = {}): SeoFile[] {
  const sheets = sheetPages();
  const indexes = sheetIndexPages();
  const landings = landingPages();
  return [
    { path: "robots.txt", body: robotsTxt() },
    { path: "sitemap.xml", body: sitemapXml() },
    ...SEO_LOCALES.map((locale) => ({
      path: `${privacyPath(locale)}/index.html`,
      body: privacyDocument(locale, options),
    })),
    ...indexes.map((page) => ({ path: page.file, body: worksheetIndexHtmlFor(page, options) })),
    ...sheets.map((page) => ({ path: page.file, body: renderSeoPage(page, sheetBody(page), options) })),
    ...landings.map((page) => ({ path: page.file, body: renderSeoPage(page, landingBody(page), options) })),
    ...storyShelfPages().map((page) => ({ path: page.file, body: renderSeoPage(page, storyShelfBody(page), options) })),
  ];
}

function worksheetIndexHtmlFor(page: SeoPage, options?: AcademySeoOptions): string {
  if (page.locale.id === "en") return worksheetIndexHtml(options);
  const cards = WORKSHEETS.map((sheet) => {
    const localized = sheetPages().find((row) => row.locale.id === page.locale.id && row.sheet?.slug === sheet.slug);
    const title = localized?.h1 ?? sheet.h1;
    const description = localized?.description ?? sheet.description;
    return `<a class="card" href="${sheet.slug}/"><strong>${escapeHtml(title)}</strong><small>${escapeHtml(description)}</small></a>`;
  }).join("");
  const practice = PRACTICE_SLUGS.map((slug) => `<a href="${relativeHref(page.path, `worksheets/${slug}`)}">${PRACTICE_LABELS[slug]}</a>`).join(" · ");
  return renderSeoPage(
    page,
    `<h1>${escapeHtml(page.h1)}</h1>
      <p class="lede">${escapeHtml(page.lede)}</p>
      <div class="cards">${cards}</div>
      <p class="fine">${practice}</p>
      ${crawlableExtras(page)}`,
    options,
  );
}
