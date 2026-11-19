import { TerminalLayout } from "./layouts";
import { GameProvider, LocaleProvider, SettingsProvider } from "./providers";

export function App() {
  return (
    <SettingsProvider>
      <LocaleProvider>
        <GameProvider>
          <TerminalLayout />
        </GameProvider>
      </LocaleProvider>
    </SettingsProvider>
  );
}
