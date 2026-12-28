import { useState, type ReactNode } from "react";
import { createRng } from "@terminal-void/engine";
import { justUpdated } from "@/features/update";
import { SaveManager } from "@/shared/lib/managers";
import { chooseOption, sessionView, submitText } from "@/features/session";
import { feedbackLine, MAX_HEROES, type HistoryEntry, type Session, type Turn } from "@/shared/lib/session";
import { tipFor } from "@/shared/lib/tips";
import type { Option } from "@/shared/views";
import { useLocale } from "@/shared/providers/LocaleProvider";
import { GameContext } from "./GameContext";
import type { GameContextValue, HistoryLine } from "./types";
import { usePreferences } from "./usePreferences";
import { appendHistory, firstScreen, loadedSession, loadFeedback, randomSeed } from "./utils";

/** Owns the game session (engine state, RNG, UI screen), the history and saving. */
export function GameProvider({ children }: { children: ReactNode }) {
  const { t } = useLocale();
  const { preferences, isNew, change } = usePreferences();
  const [saveManager] = useState(() => new SaveManager(MAX_HEROES));
  const [rng] = useState(() => createRng(randomSeed()));
  const [loaded] = useState(() => saveManager.load());
  const [session, setSession] = useState<Session>(() =>
    loadedSession(loaded, firstScreen(isNew && Object.keys(loaded.heroes).length + loaded.corrupt.length === 0, preferences)),
  );
  const [history, setHistory] = useState<HistoryLine[]>(() => appendHistory([], [...(justUpdated ? [feedbackLine("updated", {}, "story")] : []), ...loadFeedback(loaded)]));

  const ctx = { t, dice: preferences.dice, rng, preferences };
  const print = (entries: HistoryEntry[]) => setHistory((h) => appendHistory(h, entries));

  /** Saves what a turn asks for. Only the hero being played is worth a "saved" line; a failure always is. */
  const keep = ({ save, session: { slot: current, game, others } }: Turn): HistoryEntry[] => {
    if (current !== session.slot) saveManager.setCurrent(current);
    const done = save.map((slot) => {
      const kept = slot === current ? game : others[slot];
      return kept?.character ? saveManager.save(slot, kept) : saveManager.remove(slot);
    });
    if (done.includes(false)) return [feedbackLine("saveFailed", {}, "error")];
    return save.includes(current) && game.character ? [feedbackLine("saved", {}, "good")] : [];
  };

  // Turns use the current render's `session`, not a state updater: StrictMode would run updaters twice
  // and consume the RNG twice.
  const apply = (turn: Turn) => {
    setSession(turn.session);
    // A settings change is never a moment for a tip (and two changes at once would undo each other).
    const tip = preferences.tips && !turn.setting ? tipFor(session, turn, preferences.seenTips) : null;
    print(tip ? [...turn.entries, feedbackLine("tip", { id: tip }, "info")] : turn.entries);
    if (tip) change({ key: "seenTips", value: [...preferences.seenTips, tip] });
    if (turn.setting) change(turn.setting);
    print(keep(turn));
  };

  const value: GameContextValue = {
    game: session.game,
    view: sessionView(ctx, session),
    screen: session.screen,
    history,
    // Without a hero there is nothing to lose.
    save: () => !session.game.character || saveManager.save(session.slot, session.game),
    choose: (option: Option) => apply(chooseOption(ctx, session, option)),
    submit: (text: string) => apply(submitText(ctx, session, text)),
  };
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}
