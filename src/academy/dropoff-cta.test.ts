import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GAME_CARDS } from "./games/cards";
import { landingPages } from "./seo/landings";
import { WorksheetPage } from "./ui/worksheet";

describe("drop-off CTAs", () => {
  it("points every English game landing at that game, one Play click away", () => {
    const pages = landingPages().filter((page) => page.locale.id === "en" && page.kind === "game");
    for (const page of pages) {
      const depth = page.path.split("/").filter(Boolean).length;
      expect(page.playHref, page.path).toBe(`${"../".repeat(depth)}#/play/${page.gameId}`);
      expect(page.gameId).toBeTruthy();
    }
  });

  it("pairs Print this and Play it on practice worksheet pages, starting the matching game", () => {
    const add = GAME_CARDS.find((game) => game.id === "add");
    expect(add?.sheetScreen).toBe("sheet-add");
    const previousWindow = globalThis.window;
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        location: { search: "", href: "https://squisheeacademy.com/worksheets/add-subtract/" },
        history: { replaceState() {} },
        localStorage: { getItem: () => null, setItem() {}, removeItem() {}, clear() {} },
      },
    });
    try {
    const html = renderToStaticMarkup(createElement(WorksheetPage, { game: "add" }));
    expect(html).toContain("Print this");
    expect(html).toContain("Play it");
    expect(html).toContain("#/play/add");
    const printAt = html.indexOf("Print this");
    const playAt = html.indexOf("Play it");
    const titleAt = html.indexOf("worksheet");
    expect(printAt).toBeGreaterThan(0);
    expect(playAt).toBeGreaterThan(0);
    expect(printAt).toBeLessThan(titleAt);
    expect(playAt).toBeLessThan(titleAt);
    expect(html).toContain("ac-sheet-actions");
    } finally {
      if (previousWindow) Object.defineProperty(globalThis, "window", { configurable: true, value: previousWindow });
      else delete (globalThis as { window?: unknown }).window;
    }
  });

  it("keeps Sharing answer tiles in one row above the sticky card footer on short phones", () => {
    const css = readFileSync(new URL("./academy.css", import.meta.url), "utf8");
    expect(css).toContain(".ac-shell:not(.is-boss) .ac-share-play .ac-choices");
    expect(css).toContain("grid-template-columns: repeat(4, minmax(0, 1fr))");
    expect(css).toContain("margin-bottom: 16px");
  });
});
