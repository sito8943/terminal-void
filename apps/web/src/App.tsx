import { TerminalLayout } from "./layouts";
import { GameProvider, LocaleProvider, SettingsProvider, SoundProvider } from "./providers";

export function App() {
  return (
    <SettingsProvider>
      <LocaleProvider>
        <SoundProvider>
          <GameProvider>
            <TerminalLayout />
          </GameProvider>
        </SoundProvider>
      </LocaleProvider>
    </SettingsProvider>
  );
}
