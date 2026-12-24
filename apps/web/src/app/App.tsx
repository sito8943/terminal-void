import { TerminalLayout } from "./layouts";
import { GameProvider } from "@/app/providers";
import { LocaleProvider, SettingsProvider, SoundProvider } from "@/shared/providers";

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
