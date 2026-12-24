import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

// The page's tests import with `@/` (its `src`), as page/vite.config.ts does.
export default defineConfig({
  resolve: {
    alias: [
      { find: /^@\//, replacement: `${resolve(import.meta.dirname, "page/src")}/` },
    ],
  },
});
