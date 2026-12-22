import {
  isCaster, isCharged, maxHp, maxMp, nameOf, skillError, SKILLS, skillsOf, skillUsesLeft, SPELLS, spellsOf,
  type Action, type BattlePhase, type Character,
} from "@terminal-void/engine";
import { resolveName, type Locale } from "../lang";
import { BATTLE_ROOT } from "./constants";
import type { BattleMenu, Option, ScreenView } from "./types";
import { spellDetail, tag } from "./utils";

/**
 * Battle menus: what to do → which skill or spell → which enemy. Steps with nothing to choose are
 * skipped (one enemy standing, moves that don't aim). The full moves also work typed, as shortcuts.
 */
export function battleView(t: Locale, c: Character, battle: BattlePhase, menu: BattleMenu = BATTLE_ROOT): ScreenView {
  const { enemies, heroFirst, effects } = battle;
  const standing = enemies
    .map((enemy, target) => ({ enemy, target, name: resolveName(t, nameOf(enemy)) }))
    .filter(({ enemy }) => enemy.hp > 0);
  const [only, ...others] = standing;
  const single = others.length === 0;
  const { sheet, options, lines } = t.ui;

  const act = (label: string, action: Action, echo?: string): Option => ({ label, echo, effect: { kind: "action", action } });
  const open = (label: string, to: BattleMenu): Option => ({ label, effect: { kind: "battleMenu", menu: to } });
  const enemyLine = ({ enemy, target, name }: (typeof standing)[number]) =>
    tag(sheet.fighterHp(sheet.enemyName(name, enemy.level), enemy.hp, maxHp(enemy.stats, enemy.level)), effects.marked === target && sheet.marked, !!effects.asleep[target] && sheet.asleep, !!effects.stunned[target] && sheet.stunned, !!enemy.boss && isCharged(effects) && sheet.charged);

  /** One option per enemy standing; `say` is the whole move ("Attack Goblin"). */
  const aim = (say: (enemy: string) => string, action: (target: number) => Action, who = standing): Option[] =>
    who.map((s) => act(enemyLine(s), action(s.target), say(s.name)));

  const attackTargets = aim(lines.attackTarget, (target) => ({ type: "attack", target }));
  const attack = single ? act(options.attack, { type: "attack" }) : open(options.attack, { kind: "attack" });

  const spells = spellsOf(c).map((spell) => {
    const { name } = t.content.spells[spell];
    const { cost, target } = SPELLS[spell];
    const label = sheet.spellCost(name, cost);
    // Without enough MP it goes straight to the engine, which explains why not.
    const aimed = target === "enemy" && !single && c.mp >= cost;
    const option = aimed ? open(label, { kind: "spell", spell }) : act(label, { type: "cast", spell }, name);
    return {
      spell,
      name,
      option: { ...option, detail: spellDetail(t, c, spell) },
      targets: aimed ? aim((e) => lines.useOn(name, e), (to) => ({ type: "cast", spell, target: to })) : [],
    };
  });

  const skills = skillsOf(c)
    .map((skill) => ({ skill, valid: standing.filter((s) => skillError(c, battle, skill, s.target) === null) }))
    .filter(({ valid }) => valid.length > 0)
    .map(({ skill, valid }) => {
      const { name, description } = t.content.skills[skill];
      const label = lines.usesLeft(name, skillUsesLeft(battle, skill));
      const aimed = SKILLS[skill].target === "enemy" && !single;
      const option = aimed ? open(label, { kind: "skill", skill }) : act(label, { type: "skill", skill }, name);
      return {
        skill,
        name,
        option: { ...option, detail: description },
        targets: aimed ? aim((e) => lines.useOn(name, e), (to) => ({ type: "skill", skill, target: to }), valid) : [],
      };
    });

  const back = (to: BattleMenu): Option => open(options.back, to);
  const root = {
    options: [
      attack,
      ...(skills.length > 0 ? [open(options.skills, { kind: "skills" })] : []),
      ...(spells.length > 0 ? [open(options.spells, { kind: "spells" })] : []),
      act(options.usePotion, { type: "usePotion" }),
      act(options.flee, { type: "flee" }),
    ],
  };

  const step = (): Pick<ScreenView, "question" | "options"> => {
    switch (menu.kind) {
      case "root":
        return root;
      case "attack":
        return { question: lines.attackWho, options: [...attackTargets, back(BATTLE_ROOT)] };
      case "skills":
        return { question: lines.pickSkill, options: [...skills.map((s) => s.option), back(BATTLE_ROOT)] };
      case "spells":
        return { question: lines.pickSpell, options: [...spells.map((s) => s.option), back(BATTLE_ROOT)] };
      case "skill": {
        const picked = skills.find((s) => s.skill === menu.skill);
        return picked ? { question: lines.useOnWho(picked.name), options: [...picked.targets, back({ kind: "skills" })] } : root;
      }
      case "spell": {
        const picked = spells.find((s) => s.spell === menu.spell);
        return picked ? { question: lines.useOnWho(picked.name), options: [...picked.targets, back({ kind: "spells" })] } : root;
      }
    }
  };

  // Typed shortcuts are matched by label, so the aimed moves use their full text ("Attack Goblin").
  const typed = (o: Option): Option => ({ ...o, label: o.echo ?? o.label });
  const moves = [...spells, ...skills];
  const shortcuts = [
    ...root.options,
    ...moves.map((m) => m.option),
    ...attackTargets.map(typed),
    ...moves.flatMap((m) => m.targets.map(typed)),
  ];

  const hero = sheet.fighterHp(c.name, c.hp, maxHp(c.stats, c.level));
  return {
    title: t.ui.titles.battle,
    tone: "bad",
    lines: [
      tag(
        isCaster(c) ? `${hero}   ${sheet.mp(c.mp, maxMp(c.stats, c.level))}` : hero,
        effects.hidden && sheet.hidden,
        effects.shielded && sheet.shielded,
        effects.reckless && sheet.reckless,
        effects.guarded && sheet.guarded,
        effects.evading && sheet.evading,
      ),
      ...standing.map(enemyLine),
      heroFirst ? sheet.actsFirst(c.name) : single && only ? sheet.actsFirst(only.name) : sheet.enemiesFirst,
    ],
    ...step(),
    shortcuts,
  };
}
