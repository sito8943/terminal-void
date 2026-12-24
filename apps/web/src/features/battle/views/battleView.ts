import { entryOf, type Action, type BattlePhase, type Character } from "@terminal-void/engine";
import type { BattleMove, GameLook } from "@terminal-void/look";
import { resolveName, type Locale } from "@/lang";
import { attacksPerAction, dataOf, skillError, skillsOf, skillUsesLeft, spellError, spellsOf } from "@/shared/lib/engine";
import { LOOK } from "@/shared/lib/game";
import { BATTLE_ROOT } from "@/shared/views/constants";
import type { BattleMenu, Option, ScreenView } from "@/shared/views/types";
import { countNames, foeLine, heroLine, inOrder, potionIds, spellDetail, tag, toFoe } from "@/shared/views/utils";

/**
 * The hero's turn: what to do → which skill or spell → which enemy, until nothing is left or the player ends it. Only what
 * can be done now is listed. Steps with nothing to choose are skipped (one enemy standing, moves that don't aim). Spells
 * that hit several times ask once per hit. The full moves also work typed, as shortcuts. The game may put a class's
 * options in another order (`orders`).
 */
export function battleView(
  t: Locale,
  c: Character,
  battle: BattlePhase,
  menu: BattleMenu = BATTLE_ROOT,
  orders: GameLook["battleOrder"] = LOOK.battleOrder,
): ScreenView {
  const { enemies, order, budget, effects } = battle;
  const { sheet, options, lines } = t.ui;
  const foes = enemies.map((enemy, target) =>
    toFoe(t, enemy, effects.marked === target && sheet.marked, !!effects.asleep[target] && sheet.asleep),
  );
  const standing = foes.map((foe, target) => ({ ...foe, target })).filter(({ enemy }) => enemy.hp > 0);
  const single = standing.length === 1;

  const act = (label: string, action: Action, echo?: string): Option => ({ label, echo, effect: { kind: "action", action } });
  const open = (label: string, to: BattleMenu): Option => ({ label, effect: { kind: "battleMenu", menu: to } });

  /** One option per enemy standing; `say` is the whole move ("Attack Goblin"). */
  const aim = (say: (enemy: string) => string, action: (target: number) => Action, who = standing): Option[] =>
    who.map((s) => act(foeLine(s), action(s.target), say(s.name)));

  const attackTargets = aim(lines.attackTarget, (target) => ({ type: "attack", target }));
  const attacks = budget.attacks + budget.actions * attacksPerAction(c);
  const attackLabel = attacks > 1 ? lines.usesLeft(options.attack, attacks) : options.attack;
  const attack = single ? act(attackLabel, { type: "attack" }, options.attack) : open(attackLabel, { kind: "attack" });

  const castable = budget.actions > 0 ? spellsOf(c).filter((k) => !dataOf("spells", k).reaction) : [];
  const spells = castable.map((spell) => {
    const name = resolveName(t, { ref: "spell", id: spell });
    const { cost, target } = dataOf("spells", spell);
    const label = cost > 0 ? sheet.spellCost(name, cost) : name;
    const valid = standing.filter((s) => spellError(c, battle, spell, s.target) === null);
    // When no enemy works (not enough MP, everyone asleep) it goes straight to the engine, which explains why not.
    const aimed = target === "enemy" && !single && valid.length > 0;
    const option = aimed ? open(label, { kind: "spell", spell }) : act(label, { type: "cast", spell }, name);
    return {
      spell,
      name,
      option: { ...option, detail: spellDetail(t, c, spell) },
      targets: aimed ? aim((e) => lines.useOn(name, e), (to) => ({ type: "cast", spell, target: to }), valid) : [],
    };
  });

  const skills = skillsOf(c)
    .map((skill) => ({ skill, valid: standing.filter((s) => skillError(c, battle, skill, s.target) === null) }))
    .filter(({ valid }) => valid.length > 0)
    .map(({ skill, valid }) => {
      const name = resolveName(t, { ref: "skill", id: skill });
      const description = entryOf(t.content.skills, skill)?.description;
      const left = skillUsesLeft(battle, skill);
      const label = left === null ? name : lines.usesLeft(name, left);
      const aimed = dataOf("skills", skill).target === "enemy" && !single;
      const option = aimed ? open(label, { kind: "skill", skill }) : act(label, { type: "skill", skill }, name);
      return {
        skill,
        name,
        option: { ...option, detail: description },
        targets: aimed ? aim((e) => lines.useOn(name, e), (to) => ({ type: "skill", skill, target: to }), valid) : [],
      };
    });

  /** Next hit of a spell with several: every enemy, or all the hits left at the last one picked. Nothing is spent until the final pick. */
  const splitStep = (spell: string, name: string, hits: number, aimed: number[]): Pick<ScreenView, "question" | "options"> => {
    const names = (targets: number[]) => countNames(targets.map((i) => foes[i]?.name ?? ""));
    const pick = (label: string, added: number[]): Option => {
      const targets = [...aimed, ...added];
      if (targets.length < hits) return open(label, { kind: "spell", spell, aimed: targets });
      return act(label, { type: "cast", spell, target: targets }, lines.useOn(name, names(targets)));
    };
    const last = aimed.at(-1);
    const left = hits - aimed.length;
    return {
      question: lines.splitWho(name, aimed.length + 1, hits, names(aimed)),
      options: [
        ...(last !== undefined && left > 1 ? [pick(lines.restAt(names([last])), Array<number>(left).fill(last))] : []),
        ...standing.map((s) => pick(foeLine(s), [s.target])),
        back(last === undefined ? { kind: "spells" } : { kind: "spell", spell, aimed: aimed.slice(0, -1) }),
      ],
    };
  };

  const back = (to: BattleMenu): Option => ({ ...open(options.back, to), icon: "back" });
  const reaction = spellsOf(c).some((k) => dataOf("spells", k).reaction)
    ? [{ ...act(effects.reactions ? options.reactionsOff : options.reactionsOn, { type: "toggleReactions" }), detail: lines.reactionsDetail }]
    : [];
  // Written in the usual order, which is what a class without its own gets.
  const byMove: Record<BattleMove, Option[]> = {
    attack: attacks > 0 ? [{ ...attack, icon: "attack" }] : [],
    skills: skills.length > 0 ? [{ ...open(options.skills, { kind: "skills" }), icon: "skills" }] : [],
    spells: spells.length > 0 ? [{ ...open(options.spells, { kind: "spells" }), icon: "spells" }] : [],
    potions: potionIds(c, battle).map((id) => ({
      ...act(lines.usePotion(resolveName(t, { ref: "item", id })), { type: "usePotion", id }),
      icon: "potion",
      detail: entryOf(t.content.items, id)?.description,
    })),
    flee: budget.actions > 0 ? [{ ...act(options.flee, { type: "flee" }), icon: "flee" }] : [],
    reactions: reaction,
    endTurn: [{ ...act(options.endTurn, { type: "endTurn" }), icon: "endTurn" }],
  };
  const root = { options: inOrder(byMove, orders?.[c.stats.id]) };

  const step = (): Pick<ScreenView, "question" | "options"> => {
    switch (menu.kind) {
      case "root":
        return root;
      case "attack":
        if (attacks <= 0) return root;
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
        const { hits = 1 } = dataOf("spells", menu.spell);
        if (picked && picked.targets.length > 0 && hits > 1) return splitStep(picked.spell, picked.name, hits, menu.aimed ?? []);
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

  // Enemies of the same kind in a row are named once: "Skeleton 2 → 1 → Ada".
  const turns = order.filter((who) => who === "hero" || (enemies[who]?.hp ?? 0) > 0).map((who, i, all) => {
    if (who === "hero") return c.name;
    const before = all[i - 1];
    const enemy = enemies[who];
    const repeated = typeof before === "number" && enemies[before]?.id === enemy?.id && enemy?.number;
    return repeated ? String(repeated) : (foes[who]?.name ?? "");
  });
  return {
    title: t.ui.titles.battle,
    tone: "bad",
    lines: [
      tag(heroLine(t, c), effects.hidden && sheet.hidden, effects.aiming && sheet.aiming, !effects.reactions && sheet.noReactions),
      sheet.turnOrder(turns),
      sheet.turnLeft({ action: budget.actions > 0, attacks: budget.attacks, bonus: budget.bonus }),
    ],
    ...step(),
    shortcuts,
    foes,
  };
}
