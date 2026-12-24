// The parts of the page that come from the game. Pure text: no files, no Node.

import type { AppLook, GameFont } from "@terminal-void/look";
import { HEAD_MARK, MANIFEST_FILE, MONO_FALLBACK } from "./constants";

const attribute = (text: string): string =>
  text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

/** Relative, so the build works from any address. */
const address = (file: string): string => `./${file}`;

// block = never paint the fallback; the font is preloaded.
const fontFace = ({ family, file }: GameFont, addressOf: (file: string) => string): string =>
  `@font-face{font-family:${JSON.stringify(family)};src:url(${JSON.stringify(addressOf(file))}) format("woff2");font-weight:400;font-style:normal;font-display:block}`;

const fontPreload = ({ file }: GameFont): string =>
  `<link rel="preload" href="${attribute(address(file))}" as="font" type="font/woff2" crossorigin />`;

/**
 * The game's font and color tokens. Unlayered, so they win over the neutral ones of Tailwind's theme (global.css). `addressOf`: where a
 * file of public/ is; the desktop studio, which has no public/ of its own, gives its own.
 */
export function themeCss({ colors, font }: Pick<AppLook, "colors" | "font">, addressOf: (file: string) => string = address): string {
  const tokens = Object.entries(colors).map(([name, value]) => `--color-${name}:${value};`);
  const mono = font ? `${JSON.stringify(font.family)}, ${MONO_FALLBACK}` : MONO_FALLBACK;
  return [...(font ? [fontFace(font, addressOf)] : []), `:root{${tokens.join("")}--font-mono:${mono}}`].join("\n");
}

export function headHtml(app: AppLook): string {
  const { page } = app.icons;
  return [
    ...(app.font ? [fontPreload(app.font)] : []),
    `<meta name="theme-color" content="${attribute(app.colors.bg)}" />`,
    `<meta name="description" content="${attribute(app.description)}" />`,
    `<link rel="manifest" href="${address(MANIFEST_FILE)}" />`,
    `<link rel="icon" type="${attribute(page.type)}" href="${attribute(address(page.src))}" />`,
    `<link rel="apple-touch-icon" href="${attribute(address(page.src))}" />`,
    `<title>${attribute(app.name)}</title>`,
    `<style>\n${themeCss(app)}\n</style>`,
  ].join("\n    ");
}

export function fillHtml(html: string, app: AppLook): string {
  if (!html.includes(HEAD_MARK)) throw new Error(`index.html needs ${HEAD_MARK}`);
  // A function, so a "$" in the game's texts stays as it is.
  return html.replace(HEAD_MARK, () => headHtml(app));
}

/** What "install app" reads. No `id`: adding one would make browsers treat an installed game as another app. */
export const manifestOf = ({ name, shortName, description, colors, icons }: AppLook) => ({
  name,
  short_name: shortName,
  description,
  start_url: "./",
  scope: "./",
  display: "standalone",
  background_color: colors.bg,
  theme_color: colors.bg,
  icons: icons.app,
});

export const manifestText = (app: AppLook): string => `${JSON.stringify(manifestOf(app), null, 2)}\n`;

/** Old caches are found by it: each game needs its own, and it must not change between versions. */
export const cachePrefix = (id: string): string => `${id}-`;
