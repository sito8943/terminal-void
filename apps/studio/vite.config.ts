import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { resolve, sep } from "node:path";
import { defineConfig, type Plugin } from "vite";

/** The studio's page, the same one `terminal-void studio` serves. */
const PAGE_SRC = resolve(import.meta.dirname, "../../packages/kit/page/src");
/** The game, played inside the studio (play.html). */
const WEB_SRC = resolve(import.meta.dirname, "../web/src");
/** Where the played game comes from: the folder the studio has open, read when the play window starts. */
const CHOSEN_GAME = resolve(import.meta.dirname, "src/play/chosen.ts");

const WEB_APP = "virtual:web-app";

/** `@/` is the `src` of whoever imports it: the web app's files and the page's each keep their own. This app's files use `./`. */
const srcAliases = (): Plugin => ({
  name: "src-aliases",
  enforce: "pre",
  resolveId(source, importer) {
    if (source === "#game" || source === "#game/look") return CHOSEN_GAME;
    // The web app, by a name TypeScript doesn't follow: its `@/` can't be told apart from the page's there (src/play/web.d.ts).
    if (source === WEB_APP) return resolve(WEB_SRC, "app/mount.tsx");
    if (!source.startsWith("@/")) return undefined;
    const src = importer?.startsWith(WEB_SRC + sep) ? WEB_SRC : PAGE_SRC;
    return this.resolve(`${src}/${source.slice(2)}`, importer, { skipSelf: true });
  },
});

// The desktop studio: the kit's page in a Tauri window, and the web app in another to play.
export default defineConfig({
  root: import.meta.dirname,
  plugins: [srcAliases(), react(), tailwindcss()],
  resolve: { dedupe: ["react", "react-dom"] },
  // Tauri waits on this port (src-tauri/tauri.conf.json).
  server: { port: 4410, strictPort: true },
  clearScreen: false,
  build: {
    outDir: "dist",
    emptyOutDir: true,
    chunkSizeWarningLimit: 1500,
    rollupOptions: { input: { studio: resolve(import.meta.dirname, "index.html"), play: resolve(import.meta.dirname, "play.html") } },
  },
});
