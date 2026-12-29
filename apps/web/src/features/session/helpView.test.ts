import { describe, expect, it } from "vitest";
import { LOCALES } from "@/lang";
import { createGame } from "@/shared/lib/engine";
import { SCREENS } from "@/shared/lib/screens";
import { createSession, type Session } from "@/shared/lib/session";
import { sessionView, submitText } from "./session";
import { DEFAULT_SETTINGS } from "@/shared/lib/settings";
import { HELP_TOPICS } from "@/shared/views/constants";
import { helpView } from "@/features/history";

const t = LOCALES.en;
const ctx = { t, dice: DEFAULT_SETTINGS.dice, rng: () => 0.5 };
const run = (commands: string[], from: Session = createSession(createGame())) =>
  commands.reduce((s, command) => submitText(ctx, s, command).session, from);
const title = (s: Session) => sessionView(ctx, s).title;

describe("how to play", () => {
  it("says what advantage does in each game", () => {
    const { lines } = t.ui.help.topics.advantage;
    const numbers = { fumble: 1, crit: 20, flee: 11, goldLost: 50, firstRisk: 15, maxRisk: 50, perfect: 20, maxLevel: 20, sureSpells: false, reactionSpells: false };
    expect(lines({ ...numbers, advantageDice: 2, advantageBonus: 0 })[0]).toContain("two d20");
    expect(lines({ ...numbers, advantageDice: 3, advantageBonus: 0 })[1]).toBe("Disadvantage: roll 3 d20 and keep the lowest one.");
    expect(lines({ ...numbers, advantageDice: 1, advantageBonus: 5 })[0]).toBe("Advantage: add 5 to the d20.");
  });

  it("opens from the title and goes back there", () => {
    const list = run(["how to play"]);
    expect(title(list)).toBe("How to play");
    expect(title(run(["dice"], list))).toBe("Dice");
    expect(title(run(["dice", "back"], list))).toBe("How to play");
    expect(run(["dice", "back", "back"], list).screen).toBe(SCREENS.title);
  });

  it("opens from the game menu, right before Main Menu, and goes back there", () => {
    const menu = run(["new", "human", "female", "warrior", "Ada"]);
    const labels = sessionView(ctx, menu).options.map((o) => o.label);
    expect(labels[labels.indexOf("Main Menu") - 1]).toBe("How to play");
    expect(run(["how", "back"], menu).screen).toBe(SCREENS.menu);
  });

  it("has every topic in every language, with the game's numbers", () => {
    for (const locale of Object.values(LOCALES)) {
      for (const topic of HELP_TOPICS) {
        const view = helpView(locale, { from: SCREENS.title, topic });
        expect(view.lines.length).toBeGreaterThan(2);
        expect(view.lines.join()).not.toMatch(/undefined|NaN/);
      }
    }
    expect(helpView(t, { from: SCREENS.title, topic: "camp" }).lines.join()).toContain("15% on the first rest, more each time, up to 50%");
  });
});
