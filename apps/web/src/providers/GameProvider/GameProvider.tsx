import { useState, type ReactNode } from "react";
import { createRng } from "@terminal-void/engine";
import { createGame } from "../../lib/engine";
import { SaveManager } from "../../lib/managers";
import { justUpdated } from "../../lib/pwa";
import { tipFor } from "../../lib/tips";
import { chooseOption, createSession, feedbackLine, sessionView, submitText, type HistoryEntry, type Session, type Turn } from "../../lib/session";
import type { Option } from "../../views";
import { useLocale } from "../LocaleProvider";
import { GameContext } from "./GameContext";
import type { GameContextValue, HistoryLine } from "./types";
import { usePreferences } from "./usePreferences";
import { appendHistory, firstScreen, loadFeedback, randomSeed } from "./utils";

/** Owns the game session (engine state, RNG, UI screen), the history and saving. */
export function GameProvider({ children }: { children: ReactNode }) {
  const { t } = useLocale();
  const { preferences, isNew, change } = usePreferences();
  const [saveManager] = useState(() => new SaveManager());
  const [rng] = useState(() => createRng(randomSeed()));
  const [loaded] = useState(() => saveManager.load());
  const [session, setSession] = useState<Session>(() =>
    createSession(loaded.status === "ok" ? loaded.state : createGame(), firstScreen(isNew && loaded.status === "empty", preferences)),
  );
  const [history, setHistory] = useState<HistoryLine[]>(() => appendHistory([], [...(justUpdated ? [feedbackLine("updated", {}, "story")] : []), ...loadFeedback(loaded)]));

  const ctx = { t, dice: preferences.dice, rng, preferences };
  const print = (entries: HistoryEntry[]) => setHistory((h) => appendHistory(h, entries));

  // Turns use the current render's `session`, not a state updater: StrictMode would run updaters twice
  // and consume the RNG twice.
  const apply = (turn: Turn) => {
    setSession(turn.session);
    // A settings change is never a moment for a tip (and two changes at once would undo each other).
    const tip = preferences.tips && !turn.setting ? tipFor(session, turn, preferences.seenTips) : null;
    print(tip ? [...turn.entries, feedbackLine("tip", { id: tip }, "info")] : turn.entries);
    if (tip) change({ key: "seenTips", value: [...preferences.seenTips, tip] });
    if (turn.setting) change(turn.setting);
    if (turn.save) print([saveManager.save(turn.session.game) ? feedbackLine("saved", {}, "good") : feedbackLine("saveFailed", {}, "error")]);
  };

  const value: GameContextValue = {
    game: session.game,
    view: sessionView(ctx, session),
    history,
    // Without a hero there is nothing to lose.
    save: () => !session.game.character || saveManager.save(session.game),
    choose: (option: Option) => apply(chooseOption(ctx, session, option)),
    submit: (text: string) => apply(submitText(ctx, session, text)),
  };
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}
