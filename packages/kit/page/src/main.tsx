import "@sito/ui/styles.css";
import "./styles/theme.css";
import "./styles/studio.css";
import { ToastProvider } from "@sito/ui";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { WORDS } from "./lang";
import { StudioProvider } from "./providers";

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root");
createRoot(root).render(
  <StrictMode>
    <ToastProvider placement="bottom-right" closeLabel={WORDS.close} label={WORDS.notices}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </ToastProvider>
  </StrictMode>,
);
