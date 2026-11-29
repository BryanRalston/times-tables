import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GAME_CARDS } from "../games/cards";
import { WorksheetPage } from "../ui/worksheet";
import { WORKSHEETS } from "./catalog";
import { academySeoFiles, sitemapXml, worksheetHtml, worksheetIndexHtml } from "./html";
import { sheetPages } from "./landings";

const TYPE_SLUGS = ["multiplication-facts", "coins-and-bills", "clock-faces"] as const;

function withWindow<T>(href: string, run: () => T): T {
  const previousWindow = globalThis.window;
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      location: { search: "", href },
      history: { replaceState() {} },
      localStorage: { getItem: () => null, setItem() {}, removeItem() {}, clear() {} },
    },
  });
  try {
    return run();
  } finally {
    if (previousWindow) Object.defineProperty(globalThis, "window", { configurable: true, value: previousWindow });
    else delete (globalThis as { window?: unknown }).window;
  }
}

describe("new printable worksheet types", () => {
  it("publishes crawlable static pages with real problems, not a JS-only shell", () => {
    const facts = WORKSHEETS.find((sheet) => sheet.slug === "multiplication-facts");
    const money = WORKSHEETS.find((sheet) => sheet.slug === "coins-and-bills");
    const clocks = WORKSHEETS.find((sheet) => sheet.slug === "clock-faces");
    expect(facts && money && clocks).toBeTruthy();
    const tableFacts = facts!.items.filter((item) => /^\d+ × \d+ =$/.test(item.prompt));
    expect(tableFacts.length).toBeGreaterThanOrEqual(30);
    expect(tableFacts.length).toBeLessThanOrEqual(36);
    expect(facts!.items.filter((item) => item.prompt.startsWith("Which is a factor")).length).toBe(2);

    const factsHtml = worksheetHtml(facts!);
    expect(factsHtml).toContain("2 × 3 =");
    expect(factsHtml).toContain("The 2s");
    expect(factsHtml).toContain("Which is a factor of 24");
    expect(factsHtml).toContain("Answer key");
    expect(factsHtml).toContain('href="../../#/play/times">Play it</a>');
    expect(factsHtml).toContain("Print this");
    expect(factsHtml).not.toContain('src="/src/academy/main.tsx"');
    const scripts = factsHtml.match(/<script\b[^>]*>/g) ?? [];
    expect(scripts.every((tag) => tag.includes('type="application/ld+json"'))).toBe(true);

    const moneyHtml = worksheetHtml(money!);
    expect(moneyHtml).toContain('class="pile"');
    expect(moneyHtml).toContain("$1");
    expect(moneyHtml).toContain("You pay with $1");
    expect(moneyHtml).toContain('href="../../#/play/money">Play it</a>');
    expect(moneyHtml).toContain(money!.items[0]!.answer);

    const clockHtml = worksheetHtml(clocks!);
    expect(clockHtml).toContain("What time is it?");
    expect((clockHtml.match(/<svg class="clock"/g) ?? []).length).toBe(clocks!.items.length);
    expect(clockHtml).toContain("2:30");
    expect(clockHtml).toContain('href="../../#/play/time">Play it</a>');
  });

  it("lists the new types from the worksheets index, sitemap, and all seven languages", () => {
    const index = worksheetIndexHtml();
    expect(index).toContain("multiplication-facts/");
    expect(index).toContain("coins-and-bills/");
    expect(index).toContain("clock-faces/");
    expect(index).toContain("Times tables");
    expect(index).toContain("Telling time");
    expect(index).toContain("Money");
    const factsAt = index.indexOf("multiplication-facts/");
    const mixedAt = index.indexOf("multiplication-mixed/");
    expect(factsAt).toBeGreaterThan(0);
    expect(factsAt).toBeLessThan(mixedAt);

    const xml = sitemapXml();
    const files = academySeoFiles();
    for (const slug of TYPE_SLUGS) {
      expect(xml).toContain(`<loc>https://squisheeacademy.com/worksheets/${slug}/</loc>`);
      expect(xml).toContain(`<loc>https://squisheeacademy.com/es/worksheets/${slug}/</loc>`);
      expect(xml).toContain(`<loc>https://squisheeacademy.com/ar/worksheets/${slug}/</loc>`);
      expect(files.some((file) => file.path === `worksheets/${slug}/index.html`)).toBe(true);
      expect(files.some((file) => file.path === `zh-hans/worksheets/${slug}/index.html`)).toBe(true);
    }
    const locales = new Set(sheetPages().filter((page) => page.sheet && TYPE_SLUGS.includes(page.sheet.slug as (typeof TYPE_SLUGS)[number])).map((page) => page.locale.id));
    expect([...locales].sort()).toEqual(["ar", "en", "es", "fr", "hi", "pt-BR", "zh-Hans"]);
  });

  it("gives the practice-app sheets a level picker, New problems, an answer key, and Play it", () => {
    const expected = [
      { game: "times", slug: "times-tables", play: "#/play/times" },
      { game: "money", slug: "money", play: "#/play/money" },
      { game: "time", slug: "telling-time", play: "#/play/time" },
    ] as const;
    for (const row of expected) {
      const card = GAME_CARDS.find((game) => game.id === row.game);
      expect(card?.sheetSlug).toBe(row.slug);
      const html = withWindow(`https://squisheeacademy.com/worksheets/${row.slug}/`, () =>
        renderToStaticMarkup(createElement(WorksheetPage, { game: row.game })),
      );
      expect(html, row.game).toContain("Print this");
      expect(html, row.game).toContain("Play it");
      expect(html, row.game).toContain(row.play);
      expect(html, row.game).toContain("New problems");
      expect(html, row.game).toContain("Answer key");
      expect(html, row.game).toContain("<select");
      expect(html, row.game).toContain("ac-sheet-actions");
      if (row.game === "times") {
        expect(html).toContain("Table");
        expect(html).toContain("×");
      }
      if (row.game === "time") expect(html).toContain('class="ac-clock-grid"');
      if (row.game === "money") expect(html).toContain("ac-coin-row");
    }
  });

  it("hides page chrome in print, grids problems, and puts the answer key on page 2", () => {
    const src = readFileSync(new URL("./html.ts", import.meta.url), "utf8");
    const printAt = src.indexOf("@media print");
    const printEnd = src.indexOf("`;", printAt);
    expect(printAt).toBeGreaterThan(0);
    const printCss = src.slice(printAt, printEnd);
    for (const selector of [".noprint", ".shot", ".langs", "nav.links", ".standards", ".note"]) {
      expect(printCss, selector).toContain(selector);
    }
    expect(printCss).toContain("display: none !important");
    expect(printCss).toContain("grid-template-columns: repeat(3, 1fr)");
    expect(printCss).toContain(".key { break-before: page;");
    expect(src).toContain("ol.problems.has-groups");
    expect(src).toContain("grid-template-columns: 1fr 1fr");

    const clocks = worksheetHtml(WORKSHEETS.find((sheet) => sheet.slug === "clock-faces")!);
    const money = worksheetHtml(WORKSHEETS.find((sheet) => sheet.slug === "coins-and-bills")!);
    const facts = worksheetHtml(WORKSHEETS.find((sheet) => sheet.slug === "multiplication-facts")!);
    expect(clocks).toContain('<ol class="problems has-clocks">');
    expect(money).toContain('<ol class="problems has-piles">');
    expect(facts).toContain('<ol class="problems has-groups">');
    expect(facts).toContain('<li class="skill-head">The 2s</li><li>');
    expect(facts).toContain(">2 × 3 =");
    expect(facts).not.toContain('<li><h3 class="skill">');
    expect(facts).toContain('<li class="wide">');
    for (const html of [clocks, money, facts]) {
      expect(html).toContain('class="play cta-pair noprint"');
      expect(html).toContain('class="shot"');
      expect(html).toContain('onerror="this.remove()"');
    }
  });
});
