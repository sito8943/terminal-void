import "@sito/ui/styles.css";
import "@/styles/theme.css";
import "@/styles/core.css";
import "@/styles/new-game.css";
import "./start.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { mountStudio } from "@/app/mount";
import { installDevErrorOverlay } from "@/app/lib/devErrorOverlay";
import { tauriBackend } from "../shared/lib/backend";
import { isGame } from "../shared/lib/game";
import { keepOpen, keepRecent, readOpen } from "../shared/lib/recent";
import { Start } from "./Start";

const element = document.getElementById("root");
if (!element) throw new Error("index.html has no #root");
const root = element;
// In development, a crash shows its error in red instead of a white window.
installDevErrorOverlay(root);

/** The studio on that game, in place of the start. To open another one, the window starts again. */
async function openGame(folder: string) {
  const backend = await tauriBackend(folder);
  keepRecent(folder);
  keepOpen(folder);
  start.unmount();
  mountStudio(root, backend);
}

const start = createRoot(root);
const showStart = () =>
  start.render(
    <StrictMode>
      <Start onOpen={openGame} />
    </StrictMode>,
  );

/** After a reload, the game that was open, where it was; if it is gone, the start. */
async function reopen(folder: string) {
  try {
    if (await isGame(folder)) return await openGame(folder);
  } catch {
    // It can't be read any more: the maker picks it again.
  }
  keepOpen(undefined);
  showStart();
}

const wasOpen = readOpen();
if (wasOpen === undefined) showStart();
else void reopen(wasOpen);
