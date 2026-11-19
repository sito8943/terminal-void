import { TerminalLayout } from "./layouts";
import { GameProvider, LocaleProvider } from "./providers";

export function App() {
  return (
    <LocaleProvider>
      <GameProvider>
        <TerminalLayout />
      </GameProvider>
    </LocaleProvider>
  );
}
