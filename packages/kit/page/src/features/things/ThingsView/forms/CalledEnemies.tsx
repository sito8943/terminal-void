import { WORDS } from "@/lang";
import { idsOf } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { NumberedLinks } from "./NumberedLinks";

interface CalledProps extends Pick<FormProps, "project" | "actions"> {
  /** One id per enemy called: the same one may be there several times. */
  called: readonly string[];
  dataKey: string;
  onChange: (next: readonly string[]) => void;
}

/** Each enemy once, in the order first called, with how many. */
const countsOf = (called: readonly string[]): [string, number][] => [...new Set(called)].map((enemy) => [enemy, called.filter((one) => one === enemy).length]);

/** Who a skill or spell calls: one row per enemy, with its picture, how many come and a ✕, and a menu to add one. */
export function CalledEnemies({ called, dataKey, project, actions, onChange }: CalledProps) {
  const words = WORDS.things.called;
  const counts = countsOf(called);
  const set = (enemy: string, times: number) => {
    const next = counts.some(([one]) => one === enemy) ? counts : [...counts, [enemy, 0] as [string, number]];
    onChange(next.flatMap(([one, n]) => Array.from({ length: one === enemy ? times : n }, () => one)));
  };
  return (
    <NumberedLinks
      table="enemies"
      rows={counts}
      addable={idsOf(project.editing.data.enemies).filter((enemy) => !called.includes(enemy))}
      min={1}
      max={10}
      dataKey={dataKey}
      words={{ add: words.add, head: words.head, numberOf: words.howMany, remove: words.remove }}
      project={project}
      actions={actions}
      onSet={set}
    />
  );
}
