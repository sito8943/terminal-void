// Names, colors and icons. No asset imports: the web app's Vite config reads this file to make the page and the manifest.

import type { AppLook } from "@terminal-void/look";

export const APP: AppLook = {
  id: "drowned-bell",
  name: "The Drowned Bell",
  shortName: "Drowned Bell",
  description: "A short text RPG in a village under the tide. Works without internet.",
  colors: {
    bg: "#061220",
    fg: "#d5e6f3",
    dim: "#86a3bd",
    accent: "#ffb545",
    good: "#8fd9a8",
    bad: "#ff8078",
    warn: "#ffd479",
    story: "#8fcfea",
    dice: "#c6b4ec",
  },
  // No font file: the system's monospace font.
  icons: {
    page: { src: "icons/icon.svg", type: "image/svg+xml" },
    app: [
      { src: "icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  },
};
