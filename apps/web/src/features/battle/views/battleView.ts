import { attacksLeft, entryOf, formatDice, type Action, type BattlePhase, type Character } from "@terminal-void/engine";
import type { BattleMove, GameLook } from "@terminal-void/look";
import { conditionName, resolveName, type Locale } from "@/lang";
import { attacksPerAction, dataOf, maxHp, skillAims, skillError, skillsOf, skillUsesLeft, spellAims, spellCost, spellError, spellHits, spellsOf } from "@/shared/lib/engine";
import { LOOK } from "@/shared/lib/game";
import { BATTLE_ROOT } from "@/shared/views/constants";
import type { BattleMenu, Option, ScreenView } from "@/shared/views/types";
import { abilityPicture, countNames, foeLine, heroLine, inOrder, potionIds, spellDetail, tag, throwableIds, toFoe } from "@/shared/views/utils";
import { actOption, openMenu, typedOption } from "./utils";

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
    toFoe(t, enemy, effects.marked === target && sheet.marked, !!effects.enemyHidden[target] && sheet.hidden, ...(effects.conditions[target] ?? []).map((condition) => conditionName(t, condition).toLowerCase())),
  );
  const standing = foes.map((foe, target) => ({ ...foe, target })).filter(({ enemy }) => enemy.hp > 0);
  const single = standing.length === 1;


  /** One option per enemy standing; `say` is the whole move ("Attack Goblin"). */
  const aim = (say: (enemy: string) => string, action: (target: number) => Action, who = standing): Option[] =>
    who.map((s) => actOption(foeLine(s), action(s.target), say(s.name)));

  const ownLine = sheet.fighterHp(c.name, c.hp, maxHp(c.stats, c.level));
  const attackTargets = aim(lines.attackTarget, (target) => ({ type: "attack", target }));
  const form = effects.form ? dataOf("enemies", effects.form) : undefined;
  const attacks = attacksLeft(budget) + budget.actions * ((form?.attack.count ?? attacksPerAction(c)) - 1);
  const attackLabel = attacks > 1 ? lines.usesLeft(options.attack, attacks) : options.attack;
  const attack = single ? actOption(attackLabel, { type: "attack" }, options.attack) : openMenu(attackLabel, { kind: "attack" });

  const castable = spellsOf(c).filter((k) => {
    const { reaction, bonusAction, afterHit } = dataOf("spells", k);
    if (reaction || form || (afterHit && spellError(c, battle, k, -1) !== null)) return false;
    return bonusAction || budget.quickened ? budget.bonus : budget.actions > 0;
  });
  /** Who a move with these aims could be for: the hero, the enemies standing, or nobody to pick (then any enemy does for the check). */
  const whoFor = ({ ally, enemy }: ReturnType<typeof skillAims>) => [
    ...(ally ? [{ target: "hero" as const, label: ownLine, name: c.name }] : []),
    ...(enemy || !ally ? standing.map((s) => ({ target: s.target, label: foeLine(s), name: s.name })) : []),
  ];

  const spells = castable.map((spell) => {
    const name = resolveName(t, { ref: "spell", id: spell });
    const { hp, afterHit } = dataOf("spells", spell);
    const aims = spellAims(spell);
    const who = whoFor(aims);
    const cost = spellCost(battle, spell);
    const withMp = cost > 0 ? sheet.spellCost(name, cost) : name;
    const label = hp ? sheet.hpCost(withMp, hp) : withMp;
    const valid = who.filter(({ target }) => spellError(c, battle, spell, target) === null);
    // When nobody works (not enough MP, everyone asleep) it goes straight to the engine, which explains why not.
    // One that follows a hit goes at the enemy that was hit.
    const aimed = (aims.ally || aims.enemy) && !afterHit && who.length > 1 && valid.length > 0;
    const option = aimed ? openMenu(label, { kind: "spell", spell }) : actOption(label, { type: "cast", spell }, name);
    return {
      spell,
      name,
      option: { ...option, detail: spellDetail(t, c, spell), picture: abilityPicture("spells", spell) },
      targets: aimed ? valid.map((one) => actOption(one.label, { type: "cast", spell, target: one.target }, lines.useOn(name, one.name))) : [],
    };
  });

  const skills = skillsOf(c)
    .map((skill) => {
      const aims = skillAims(skill);
      const who = whoFor(aims);
      return { skill, isForAllies: aims.ally, isAimed: (aims.ally || aims.enemy) && who.length > 1, valid: who.filter(({ target }) => skillError(c, battle, skill, target) === null) };
    })
    .filter(({ valid }) => valid.length > 0)
    .map(({ skill, isForAllies, isAimed, valid }) => {
      const name = resolveName(t, { ref: "skill", id: skill });
      const description = entryOf(t.content.skills, skill)?.description;
      const left = skillUsesLeft(c, battle, skill);
      const { hp } = dataOf("skills", skill);
      const counted = left === null ? name : lines.usesLeft(name, left);
      const label = hp ? sheet.hpCost(counted, hp) : counted;
      const option = isAimed ? openMenu(label, { kind: "skill", skill }) : actOption(label, { type: "skill", skill }, name);
      return {
        skill,
        name,
        isForAllies,
        option: { ...option, detail: description, picture: abilityPicture("skills", skill) },
        targets: isAimed ? valid.map((one) => actOption(one.label, { type: "skill", skill, target: one.target }, lines.useOn(name, one.name))) : [],
      };
    });

  const throwables = throwableIds(c, battle).map((id) => {
    const name = resolveName(t, { ref: "item", id });
    const label = lines.throwItem(name);
    const option = single ? actOption(label, { type: "throwItem", id }) : openMenu(label, { kind: "throw", item: id });
    return {
      id,
      name,
      option: { ...option, icon: "potion" as const, detail: entryOf(t.content.items, id)?.description },
      targets: single ? [] : aim((e) => lines.useOn(label, e), (target) => ({ type: "throwItem", id, target })),
    };
  });

  const names = (targets: number[]) => countNames(targets.map((i) => foes[i]?.name ?? ""));

  /** Next hit of a spell with several: every enemy, or all the hits left at the last one picked. Nothing is spent until the final pick. */
  const splitStep = (spell: string, name: string, hits: number, aimed: number[]): Pick<ScreenView, "question" | "options"> => {
    const pick = (label: string, added: number[]): Option => {
      const targets = [...aimed, ...added];
      if (targets.length < hits) return openMenu(label, { kind: "spell", spell, aimed: targets });
      return actOption(label, { type: "cast", spell, target: targets }, lines.useOn(name, names(targets)));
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

  const back = (to: BattleMenu): Option => ({ ...openMenu(options.back, to), icon: "back" });
  // Only for reactions that run out: spells take MP, and skills may have uses.
  const canSave = spellsOf(c).some((k) => dataOf("spells", k).reaction) || skillsOf(c).some((k) => dataOf("skills", k).cost === "reaction" && dataOf("skills", k).uses !== undefined);
  const reaction = canSave
    ? [{ ...actOption(effects.reactions ? options.reactionsOff : options.reactionsOn, { type: "toggleReactions" }), detail: lines.reactionsDetail }]
    : [];
  // Written in the usual order, which is what a class without its own gets.
  const byMove: Record<BattleMove, Option[]> = {
    attack: attacks > 0 ? [{ ...attack, icon: "attack" }] : [],
    skills: skills.length > 0 ? [{ ...openMenu(options.skills, { kind: "skills" }), icon: "skills" }] : [],
    spells: spells.length > 0 ? [{ ...openMenu(options.spells, { kind: "spells" }), icon: "spells" }] : [],
    potions: potionIds(c, battle).map((id): Option => ({
      ...actOption(lines.usePotion(resolveName(t, { ref: "item", id })), { type: "usePotion", id }),
      icon: "potion",
      detail: entryOf(t.content.items, id)?.description,
    })).concat(throwables.map((th) => th.option)),
    flee: budget.actions > 0 ? [{ ...actOption(options.flee, { type: "flee" }), icon: "flee" }] : [],
    reactions: reaction,
    endTurn: [{ ...actOption(options.endTurn, { type: "endTurn" }), icon: "endTurn" }],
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
        return picked ? { question: picked.isForAllies ? lines.useOnAnyone(picked.name) : lines.useOnWho(picked.name), options: [...picked.targets, back({ kind: "skills" })] } : root;
      }
      case "throw": {
        const picked = throwables.find((th) => th.id === menu.item);
        return picked ? { question: lines.useOnWho(picked.name), options: [...picked.targets, back(BATTLE_ROOT)] } : root;
      }
      case "spell": {
        const picked = spells.find((s) => s.spell === menu.spell);
        const hits = spellHits(c, menu.spell);
        if (picked && picked.targets.length > 0 && hits > 1) return splitStep(picked.spell, picked.name, hits, menu.aimed ?? []);
        return picked ? { question: lines.useOnWho(picked.name), options: [...picked.targets, back({ kind: "spells" })] } : root;
      }
    }
  };

  // Typed shortcuts are matched by label, so the aimed moves use their full text ("Attack Goblin").
  const moves = [...spells, ...skills];
  const shortcuts = [
    ...root.options,
    ...moves.map((m) => m.option),
    ...attackTargets.map(typedOption),
    ...moves.flatMap((m) => m.targets.map(typedOption)),
    ...throwables.flatMap((th) => th.targets.map(typedOption)),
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
      tag(heroLine(t, c, form?.ac), !!effects.form && sheet.form(resolveName(t, { ref: "enemy", id: effects.form })), !!effects.tempHp && sheet.tempHp(effects.tempHp), !!effects.concentration && sheet.concentration(resolveName(t, { ref: "spell", id: effects.concentration })), !!effects.inspired && sheet.inspired(formatDice(effects.inspired.dice)), ...effects.heroConditions.map((condition) => conditionName(t, condition).toLowerCase()), effects.hidden && sheet.hidden, effects.aiming && sheet.aiming, !effects.reactions && sheet.noReactions),
      sheet.turnOrder(turns),
      sheet.turnLeft({ action: budget.actions > 0, attacks: budget.attacks + (budget.unarmed?.count ?? 0), bonus: budget.bonus }),
    ],
    ...step(),
    shortcuts,
    foes,
  };
}
