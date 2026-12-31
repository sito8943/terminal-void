import "@xyflow/react/dist/base.css";
import "@sito/ui/styles.css";
import "@/styles/theme.css";
import "@/styles/core.css";
import "@/styles/studio.css";
import "@/styles/map.css";
import "@/styles/screens.css";
import "@/styles/layout.css";
import "@/styles/things.css";
import "@/styles/new-game.css";
import { ToastProvider } from "@sito/ui";
import { CLOSE_ICON } from "@/shared/components/core";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { WORDS } from "@/lang";
import { StudioProvider } from "@/app/providers/StudioProvider";
import type { StudioBackend } from "@/shared/lib";
import { NewGameForm } from "@/features/newGame";
import type { ComponentProps } from "react";

/** The studio in `root`, on the game `backend` reads and writes: the Node server's (`httpBackend`) or the desktop app's. */
export function mountStudio(root: HTMLElement, backend: StudioBackend) {
  const app = createRoot(root);
  app.render(
    <StrictMode>
      <ToastProvider placement="top-center" closeLabel={WORDS.close} closeIcon={CLOSE_ICON} label={WORDS.notices}>
        <StudioProvider backend={backend}>
          <App />
        </StudioProvider>
      </ToastProvider>
    </StrictMode>,
  );
  return app;
}

/** In `root`, the page that makes a new game in an empty folder; what comes after it is up to `onCreate`. */
export function mountNewGame(root: HTMLElement, props: ComponentProps<typeof NewGameForm>) {
  const app = createRoot(root);
  app.render(
    <StrictMode>
      <NewGameForm {...props} />
    </StrictMode>,
  );
  return app;
}
