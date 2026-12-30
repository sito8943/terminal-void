import { Button } from "@sito/ui";
import type { Action } from "@terminal-void/engine";
import { useState } from "react";
import { InfoTip } from "@/shared/components";
import { WORDS } from "@/lang";
import { actionOf, battleOf, newTrial, play, targetsOf, type Move, type TrialChange, type Who } from "@/features/things/lib/trial";
import type { FormProps } from "@/features/things/ThingsView/types";
import { idsOf, type GameTables, type MoveTable } from "@/shared/lib";

interface Played {
  /** The game it is of: after a change to the move, a new battle starts. */
  data: GameTables;
  trial: ReturnType<typeof newTrial>;
  /** What the last move changed; null before the first one. */
  changes: readonly TrialChange[] | null;
  isPicking: boolean;
}

const begin = (data: GameTables, move: Move): Played => ({ data, trial: newTrial(data, move, Date.now()), changes: null, isPicking: false });

interface TryMoveProps extends FormProps {
  table: MoveTable;
}

/** A battle to try the skill or the spell: the hero against two enemies, with the real rules. */
export function TryMove({ table, id, project, actions }: TryMoveProps) {
  const move: Move = { table, id };
  const { data } = project.editing;
  const [kept, setPlayed] = useState(() => begin(data, move));
  const played = kept.data === data ? kept : begin(data, move);
  const words = WORDS.things.skill.trial;
  const { trial, changes, isPicking } = played;
  if (!trial) return <p className="hint">{words.none}</p>;

  const battle = battleOf(trial.state);
  const { character } = trial.state;
  const foe = actions.nameOf(idsOf(data.enemies)[0] ?? "", "enemies");
  const nameOf = (who: Who) => (who === "hero" ? words.hero : words.foe(foe, who + 1));
  const name = actions.nameOf(id, table);
  const targets = targetsOf(trial, move);
  // Like in the game: with only one it could be for, nobody asks.
  const use = () => (targets && targets.length > 1 ? setPlayed({ ...played, isPicking: true }) : act(actionOf(move, targets?.[0])));
  const act = (action: Action) => setPlayed({ data, ...play(trial, action), isPicking: false });
  const bars = [
    ...(character ? [{ who: "hero" as Who, hp: character.hp, most: trial.engine.maxHp(character.stats, character.level) }] : []),
    ...(battle?.enemies ?? []).map(({ hp, maxHp }, who) => ({ who: who as Who, hp, most: maxHp })),
  ];
  const line = (change: TrialChange): string => {
    const who = nameOf(change.who);
    if ("condition" in change) return words[change.what](who, actions.nameOf(change.condition, "conditions"));
    return "by" in change ? words[change.what](who, change.by) : words[change.what](who);
  };

  return (
    <section className="trial" aria-label={words.open}>
      <ul className="trial__bars">
        {bars.map(({ who, hp, most }) => (
          <li key={who} className="trial__one">
            <span>{nameOf(who)}</span>
            <meter min={0} max={most} value={hp} />
            <span>{`${hp}/${most}`}</span>
          </li>
        ))}
      </ul>
      <div className="trial__moves">
        {isPicking && targets ? (
          <>
            <span>{words.who}</span>
            {targets.map((target) => (
              <Button key={target} variant="outlined" size="sm" onClick={() => act(actionOf(move, target))}>
                {nameOf(target)}
              </Button>
            ))}
          </>
        ) : (
          battle && (
            <>
              {targets && (
                <Button variant="submit" color="primary" type="button" size="sm" onClick={use}>
                  {name}
                </Button>
              )}
              <Button variant="outlined" size="sm" onClick={() => act({ type: "attack" })}>
                {words.attack}
              </Button>
              <Button variant="outlined" size="sm" onClick={() => act({ type: "endTurn" })}>
                {words.endTurn}
              </Button>
            </>
          )
        )}
        <Button variant="text" size="sm" onClick={() => setPlayed(begin(data, move))}>
          {words.again}
        </Button>
        <InfoTip text={words.info} />
      </div>
      <ul className="trial__log" aria-live="polite">
        {changes?.map((change, i) => <li key={i}>{line(change)}</li>)}
        {changes?.length === 0 && <li>{words.nothing}</li>}
        {!battle && <li>{words.over}</li>}
      </ul>
    </section>
  );
}
