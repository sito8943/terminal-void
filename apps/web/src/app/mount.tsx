import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "@/styles/global.css";

/** The game in `element`. The web page adds offline play (main.tsx); the desktop studio plays it as it is. */
export function mountGame(element: HTMLElement) {
  const root = createRoot(element);
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  return root;
}
