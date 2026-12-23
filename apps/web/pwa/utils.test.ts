import type { AppLook } from "@terminal-void/look";
import { describe, expect, it } from "vitest";
import look from "../../../games/terminal-void/look.json";
import { cachePrefix, fillHtml, manifestOf } from "./utils";

const APP = look as AppLook;

const OTHER: AppLook = {
  id: "sea",
  name: 'Sea "of" <Salt>',
  shortName: "Sea",
  description: "Salt & $& water",
  colors: { bg: "#001", fg: "#002", dim: "#003", accent: "#004", good: "#005", bad: "#006", warn: "#007", story: "#008", dice: "#009" },
  font: { family: "Wave Mono", file: "fonts/wave.woff2" },
  icons: { page: { src: "i/page.png", type: "image/png" }, app: [{ src: "i/app.png", sizes: "192x192", type: "image/png", purpose: "any" }] },
};

describe("the page of a game", () => {
  const html = fillHtml("<head><!-- game-head --></head>", OTHER);

  it("takes its name, description, colors, font and icons from the game", () => {
    expect(html).toContain("<title>Sea &quot;of&quot; &lt;Salt&gt;</title>");
    expect(html).toContain('<meta name="description" content="Salt &amp; $&amp; water" />');
    expect(html).toContain('<meta name="theme-color" content="#001" />');
    expect(html).toContain('<link rel="preload" href="./fonts/wave.woff2" as="font" type="font/woff2" crossorigin />');
    expect(html).toContain('<link rel="manifest" href="./manifest.webmanifest" />');
    expect(html).toContain('<link rel="icon" type="image/png" href="./i/page.png" />');
    expect(html).toContain('<link rel="apple-touch-icon" href="./i/page.png" />');
    expect(html).toContain('@font-face{font-family:"Wave Mono";src:url("./fonts/wave.woff2") format("woff2")');
    expect(html).toContain("--color-bg:#001;--color-fg:#002;");
    expect(html).toContain('--color-dice:#009;--font-mono:"Wave Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace}');
    expect(html).not.toContain("game-head");
  });

  it("uses the system's monospace font when the game has none", () => {
    const plain = fillHtml("<!-- game-head -->", { ...OTHER, font: undefined });
    expect(plain).not.toContain("preload");
    expect(plain).not.toContain("@font-face");
    expect(plain).toContain('--color-dice:#009;--font-mono:ui-monospace, "SF Mono", Menlo, Consolas, monospace}');
  });

  it("fails without the place to put it", () => {
    expect(() => fillHtml("<head></head>", OTHER)).toThrow("game-head");
  });
});

it("the manifest of Terminal Void is the one installed games have", () => {
  expect(manifestOf(APP)).toEqual({
    name: "Terminal Void",
    short_name: "Terminal Void",
    description: "A text RPG inside a dead computer. Works without internet.",
    start_url: "./",
    scope: "./",
    display: "standalone",
    background_color: "#0b0f0c",
    theme_color: "#0b0f0c",
    icons: [
      { src: "icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  });
});

it("keeps the offline cache name of the games already installed", () => {
  expect(cachePrefix(APP.id)).toBe("terminal-void-");
});
