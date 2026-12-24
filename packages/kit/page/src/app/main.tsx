import "@xyflow/react/dist/base.css";
import "@sito/ui/styles.css";
import "@/styles/theme.css";
import "@/styles/core.css";
import "@/styles/studio.css";
import "@/styles/map.css";
import "@/styles/things.css";
import { ToastProvider } from "@sito/ui";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { WORDS } from "@/lang";
import { StudioProvider } from "@/app/providers/StudioProvider";
import { httpBackend } from "@/shared/lib";

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root");
createRoot(root).render(
  <StrictMode>
    <ToastProvider placement="top-center" closeLabel={WORDS.close} label={WORDS.notices}>
      <StudioProvider backend={httpBackend}>
        <App />
      </StudioProvider>
    </ToastProvider>
  </StrictMode>,
);
