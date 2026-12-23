// Names, colors, font and icons. No asset imports: the web app's Vite config reads this file to make the page and the manifest.

import type { AppLook } from "@terminal-void/look";

export const APP: AppLook = {
  id: "terminal-void",
  name: "Terminal Void",
  shortName: "Terminal Void",
  description: "A text RPG inside a dead computer. Works without internet.",
  colors: {
    bg: "#0b0f0c",
    fg: "#b6f5c0",
    dim: "#789c80",
    accent: "#5dff7a",
    good: "#5dff7a",
    bad: "#ff5d6c",
    warn: "#ffd65d",
    story: "#8fd3ff",
    dice: "#c4a7e7",
  },
  // Departure Mono (SIL OFL, license next to the file).
  font: { family: "Departure Mono", file: "fonts/DepartureMono-Regular.woff2" },
  icons: {
    page: { src: "icons/icon-192.png", type: "image/png" },
    app: [
      { src: "icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  },
};
