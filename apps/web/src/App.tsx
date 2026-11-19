import { TerminalLayout } from "./layouts";
import { GameProvider } from "./providers";

export function App() {
  return (
    <GameProvider>
      <TerminalLayout />
    </GameProvider>
  );
}
