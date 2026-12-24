import "@sito/ui/styles.css";
import "@/styles/theme.css";
import "@/styles/core.css";
import "@/styles/new-game.css";
import "./start.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { mountStudio } from "@/app/mount";
import { tauriBackend } from "../shared/lib/backend";
import { keepRecent } from "../shared/lib/recent";
import { Start } from "./Start";

const element = document.getElementById("root");
if (!element) throw new Error("index.html has no #root");
const root = element;

/** The studio on that game, in place of the start. To open another one, the window starts again. */
async function openGame(folder: string) {
  const backend = await tauriBackend(folder);
  keepRecent(folder);
  start.unmount();
  mountStudio(root, backend);
}

const start = createRoot(root);
start.render(
  <StrictMode>
    <Start onOpen={openGame} />
  </StrictMode>,
);
