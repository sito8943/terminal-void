import { lead, mark, plus, rolled } from "@/lang/format";
import { dice } from "./dice";
import type { GenericMessageTexts, MessageExtra } from "@/lang/types";

/** The game's own line for a hit of this attack, if it has one. */
const hitLine = (p: { attacker: string; target: string; damage: number }, attack: MessageExtra["attack"]): string | undefined => attack?.used?.({ enemy: p.attacker, target: p.target, damage: p.damage });

/** " con su Mordisco", cuando el ataque del enemigo tiene nombre. */
const using = (weapon?: string): string => (weapon ? ` con su ${weapon}` : "");

/** El nombre de un estado dentro de una línea: "queda envenenado". */
const lower = (name: string): string => name.toLowerCase();

/** What the built-in conditions do to someone, in a line: gained, resisted, ended, still on. A game's own say it in its texts. */
const GAIN: Readonly<Record<string, string>> = { prone: "cae derribado", paralyzed: "queda paralizado", asleep: "se queda dormido" };
const RESIST: Readonly<Record<string, string>> = { prone: "se mantiene en pie", paralyzed: "resiste la parálisis", asleep: "resiste el sueño" };
const END: Readonly<Record<string, string>> = { prone: "se levanta", paralyzed: "puede moverse de nuevo", asleep: "se despierta" };
const STAYS: Readonly<Record<string, string>> = { prone: "sigue en el suelo", paralyzed: "sigue paralizado y pierde el turno", asleep: "sigue dormido" };

export const messages: GenericMessageTexts = {
  "game.welcome": ({ hero, class: cls }) => `Te damos la bienvenida, ${hero}, ${cls}...`,
  "game.carry": ({ weapon, potions }) => `Llevas: ${weapon} y ${potions} pociones. Úsalas bien.`,
  "game.begins": () => "Tu aventura empieza ahora.",

  "error.noCharacter": () => "Aún no hay personaje. Empieza una partida nueva.",
  "error.inBattle": () => "¡No puedes hacer eso en mitad de un combate!",
  "error.notInBattle": () => "Aquí no hay nada contra lo que luchar.",
  "error.unknownClass": ({ class: cls }) => `Clase desconocida: ${cls}`,
  "error.unknownRace": ({ race }) => `Raza desconocida: ${race}`,
  "error.pickSubrace": ({ race }) => `Elige qué ${race}.`,
  "error.cantAttack": (p, _, { condition }) => `No puedes atacar mientras estás ${lower(condition?.name ?? p.condition)}.`,
  "error.cantFlee": (p, _, { condition }) => `No puedes huir mientras estás ${lower(condition?.name ?? p.condition)}.`,
  "error.notPlayable": ({ race }) => `Los héroes no pueden ser ${race}.`,
  "error.unknownGender": ({ gender }) => `Género desconocido: ${gender}`,
  "error.nameEmpty": () => "Tu personaje necesita un nombre. ¡Venga, sin timidez!",
  "error.nameShort": ({ min }) => `¡Muy corto! El nombre necesita al menos ${min} letras.`,
  "error.nameLetters": () => "El nombre solo puede tener letras y espacios. ¡Nada de símbolos raros!",
  "error.noSuchItem": () => "Ese objeto no está en tu bolsa.",
  "error.noCampHere": () => "No puedes acampar aquí.",
  "error.inCamp": () => "Ya has acampado. Recoge el campamento primero.",
  "error.inEncounter": () => "Decide primero qué hacer con ellos.",
  "error.noSneak": () => "Aquí no se puede pasar a escondidas.",
  "error.notCamping": () => "Primero tienes que acampar.",
  "error.noSuchWeapon": () => "Esa arma no está en tu bolsa.",
  "error.sellEquipped": () => "No puedes vender el arma que llevas equipada.",
  "error.notSellable": () => "La tienda no quiere esa arma.",
  "error.notForSale": () => "La tienda no te vende eso.",
  "error.noShopHere": () => "Aquí no hay tienda.",
  "error.notEnoughGold": ({ price }) => `No tienes oro suficiente. Necesitas ${price} de oro.`,
  "error.noExit": () => "No puedes ir allí desde aquí.",
  "error.noFeature": () => "Aquí no hay nada que intentar.",
  "error.noNpc": () => "Aquí no hay nadie así.",
  "error.noOffer": () => "No hay ninguna oferta que responder.",
  "error.noSparHere": () => "Aquí no hay con quién entrenar.",
  "error.tooHurt": ({ hp }) => `Tienes demasiadas heridas para intentarlo: un fallo puede costarte ${hp} PV.`,
  "error.noTarget": () => "No hay ningún enemigo así al que atacar.",
  "error.reaction": () => "Eso funciona solo, en el turno de los enemigos.",
  "error.noAction": () => "Ya usaste tu acción este turno.",
  "error.noBonus": () => "Ya usaste tu acción adicional este turno.",
  "error.alreadyHas": ({ enemy }, _, { condition }) => `${enemy} ya está ${lower(condition?.name ?? "")}.`,
  "error.cantRun": ({ enemy }) => `${enemy} no puede huir ahora.`,
  "error.conditionImmune": ({ enemy }) => `${enemy} es inmune a eso.`,
  "error.unknownSkill": () => "No conoces esa habilidad.",
  "error.skillSpent": ({ skill }) => `Ya no te quedan usos de ${skill} en este combate.`,
  "error.alreadyHidden": () => "Ya te has escondido.",
  "error.alreadyMarked": () => "Tu marca está en otro enemigo que sigue en pie.",
  "error.nothingToAim": () => "No te queda ningún ataque que apuntar este turno.",
  "error.noAttackLeft": () => "No te queda ningún ataque este turno.",
  "error.noHit": () => "Acierta antes a un enemigo: esto va justo después de un golpe.",
  "error.inForm": ({ form }) => `No puedes lanzar hechizos como ${form}.`,
  "error.notHurtEnough": ({ hp }) => `Esto solo cura hasta ${hp} PV.`,
  "error.alreadyInspired": () => "Ya guardas un dado.",
  "error.alreadyQuick": () => "Tu próximo hechizo ya es rápido.",
  "error.skillPassive": ({ skill }) => `${skill} actúa por sí sola cuando la necesitas.`,
  "error.unknownSpell": () => "No conoces ese hechizo.",
  "error.notEnoughMana": ({ cost }) => `No tienes suficientes PM: necesitas ${cost}.`,
  "error.notEnoughHp": ({ cost }) => `No tienes suficientes PV: cuesta ${cost} y necesitas más que eso.`,

  "move.area": ({ area }) => `=== ${area} ===`,
  "move.scenario": ({ scenario }) => `--- ${scenario} ---`,
  "move.room": ({ room }) => `Llegas a ${room}.`,

  "explore.roll": (p, show) => (show.explore ? mark(dice.explore(p)) : ""),
  "explore.surprise.appears": ({ enemy }) => `¡Un ${enemy} te embosca!`,
  "explore.surprise.group": ({ enemies }) => `¡${enemies} te emboscan!`,
  "explore.battle.appears": ({ enemy }) => `Ves un ${enemy}.`,
  "explore.battle.group": ({ enemies }) => `Ves enemigos: ${enemies}.`,
  "explore.treasure.found": ({ gold, total, dice: d, diceRoll }, show) =>
    `${lead(show.treasure && rolled(d, diceRoll))}¡Encuentras ${gold} de oro! Total: ${total}`,

  "check.sneak.success": (p, show) => `${lead(show.check && dice.check(p))}Pasas de largo sin hacer ruido.`,
  "check.sneak.fail": (p, show) => `${lead(show.check && dice.check(p))}Un paso demasiado ruidoso: ¡te han oído!`,
  "check.spot.success": (p, show) => `${lead(show.check && dice.check(p))}Te das cuenta justo a tiempo: no te sorprenden.`,
  "check.spot.fail": (p, show) => `${lead(show.check && dice.check(p))}¡Lo ves demasiado tarde!`,

  "npc.talk": ({ npc, roll }, _show, { npc: words }) => (words?.lines?.length ? `${npc}: “${words.lines[roll % words.lines.length]}”` : `${npc} no tiene nada que decir.`),
  "quest.offer": ({ npc, quest }, _show, { quest: words }) => (words?.offer?.length ? words.offer.map((line) => `${npc}: “${line}”`).join("\n") : `${npc} tiene una misión para ti: ${quest}.`),
  "quest.start": ({ quest }) => `Nueva misión: ${quest}.`,
  "quest.declined": ({ quest }) => `Ahora no: ${quest} puede esperar.`,
  "quest.objective": ({ quest }, _show, { quest: words }) => `Objetivo cumplido: ${words?.objective ?? quest}.`,
  "quest.next": ({ quest }, _show, { quest: words }) => (words?.next?.length === 1 ? `Siguiente objetivo: ${words.next[0]}.` : `Aún falta: ${words?.next?.join(", ") || quest}.`),
  "quest.ready": ({ quest, npc, room }) => `Siguiente: vuelve con ${npc} en ${room} para entregar ${quest}.`,
  "quest.done": ({ quest }, _show, { quest: words }) => {
    const said = words?.done && (words.giver === undefined ? words.done : `${words.giver}: “${words.done}”`);
    return [said, `Misión completada: ${quest}.`].filter(Boolean).join("\n");
  },
  "quest.reminder": ({ npc, quest }, _show, { quest: words }) => (words?.reminder ? `${npc}: “${words.reminder}”` : `${npc} sigue esperando: ${quest}.`),
  "quest.talk": ({ npc, quest }, _show, { quest: words }) => (words?.talk ? `${npc}: “${words.talk}”` : `Hablas con ${npc} sobre ${quest}.`),
  "npc.after": ({ npc, roll }, _show, { npc: words }) => {
    const lines = words?.after?.length ? words.after : words?.lines;
    return lines?.length ? `${npc}: “${lines[roll % lines.length]}”` : `${npc} no tiene nada que decir.`;
  },

  "spar.start": ({ enemy }) => `Combate de práctica contra ${enemy}. Entras descansado y listo.`,
  "spar.won": ({ enemy, xp }) => `${enemy} se rinde: ganas el combate${xp > 0 ? ` y aprendes de él (+${xp} XP)` : ""}.`,
  "spar.lost": ({ enemy }) => `${enemy} gana el combate. Recuperas el aliento, descansado de nuevo, y conservas todo lo que tenías.`,

  "boss.raises": (p, _show, { skill }) => skill?.used?.(p) ?? "",

  "feature.success": (p, show, { feature }) => `${lead(show.check && dice.check(p))}${feature?.success ?? ""}`,
  "feature.fail": (p, show, { feature }) => `${lead(show.check && dice.check(p))}${feature?.fail(0) ?? ""}`,
  "feature.hurt": (p, show, { feature }) =>
    `${lead(show.check && dice.check(p), show.damage && rolled(p.dice, p.diceRoll))}${feature?.fail(p.damage) ?? ""}`,
  "feature.gold": ({ gold, total, dice: d, diceRoll }, show, { feature }) =>
    `${lead(show.treasure && rolled(d, diceRoll))}${feature?.loot?.gold(gold, total) ?? ""}`,
  "feature.item": ({ item }, _show, { feature }) => feature?.loot?.item(item) ?? "",
  "feature.mana": ({ mp, dice: d, diceRoll }, show, { feature }) =>
    `${lead(show.healing && rolled(d, diceRoll))}${feature?.mana?.gained(mp) ?? ""}`,
  "feature.xp": ({ xp }, _show, { feature }) => feature?.xp?.gained(xp) ?? "",
  "feature.manaFull": (_p, _show, { feature }) => feature?.mana?.full ?? "",

  "battle.initiative": (p, show) => (show.initiative ? mark(dice.initiative(p)) : ""),
  "battle.order": ({ names }) => `Orden de turnos: ${names}.`,
  "battle.turn": ({ hero }) => `Tu turno, ${hero}.`,
  "battle.hit": (p, show, { attack }) => `${lead(show.attack && dice.attack(p), show.damage && rolled(p.dice, p.diceRoll) + plus(p.plus))}${hitLine(p, attack) ?? `${p.attacker} golpea a ${p.target}${using(p.weapon)}: ${p.damage} de daño.`}`,
  "battle.crit": (p, show, { attack }) => `${lead(show.attack && dice.attack(p), show.damage && rolled(p.dice, p.diceRoll) + plus(p.plus))}¡Golpe crítico! ${hitLine(p, attack) ?? `${p.attacker} golpea a ${p.target}${using(p.weapon)}: ${p.damage} de daño.`}`,
  "battle.miss": (p, show) => `${lead(show.attack && dice.attack(p))}${p.attacker} no acierta a ${p.target}${using(p.weapon)}.`,
  "battle.potion": ({ hero, item, hp, dice: d, diceRoll }, show) =>
    `${lead(show.healing && rolled(d, diceRoll))}${hero} usa ${item} y recupera ${hp} PV.`,
  "battle.potion.mp": ({ hero, item, mp, mpDice, mpRoll }, show) =>
    `${lead(show.healing && rolled(mpDice, mpRoll))}${hero} usa ${item} y recupera ${mp} PM.`,
  "battle.potion.both": (p, show) =>
    `${lead(show.healing && rolled(p.dice, p.diceRoll), show.healing && rolled(p.mpDice, p.mpRoll))}${p.hero} usa ${p.item} y recupera ${p.hp} PV y ${p.mp} PM.`,
  "battle.throw": (p, show) => `${lead(show.damage && rolled(p.dice, p.diceRoll))}${p.hero} lanza ${p.item} contra ${p.target}: ${p.damage} de daño.`,
  "battle.noPotions": () => "¡No te quedan pociones!",
  "battle.spell.hit": (p, show) => `${lead(show.damage && rolled(p.dice, p.diceRoll))}${p.attacker} lanza ${p.spell} contra ${p.target}: ${p.damage} de daño.`,
  "battle.spell.strike": (p, show) => `${lead(show.attack && dice.attack(p), show.damage && rolled(p.dice, p.diceRoll))}${p.attacker} acierta a ${p.target} con ${p.spell}: ${p.damage} de daño.`,
  "battle.spell.miss": (p, show) => `${lead(show.attack && dice.attack(p))}${p.attacker} falla con ${p.spell} contra ${p.target}.`,
  "battle.spell.cast": ({ hero, spell }) => `¡${hero} lanza ${spell}!`,
  "battle.spell.burst": (p, show) => `${lead(show.attack && dice.save(p), show.damage && rolled(p.dice, p.diceRoll))}${p.target} recibe ${p.damage} de daño.`,
  "battle.spell.half": (p, show) => `${lead(show.attack && dice.save(p), show.damage && rolled(p.dice, p.diceRoll))}${p.target} resiste y recibe la mitad: ${p.damage} de daño.`,
  "battle.spell.heal": ({ hero, spell, hp, dice: d, diceRoll }, show) =>
    `${lead(show.healing && rolled(d, diceRoll))}${hero} lanza ${spell} y recupera ${hp} PV.`,
  "battle.spell.drain": ({ hero, hp }) => `${hero} absorbe vida: +${hp} PV.`,
  "battle.spell.answer": ({ hero, spell, cost }) => `¡Reacción! ${hero} responde con ${spell} (${cost} PM).`,
  "battle.spell.shield": ({ hero, spell, ac, cost }) => `¡Reacción! ${hero} levanta ${spell}: +${ac} de armadura hasta su próximo turno (${cost} PM).`,
  "battle.spell.stopped": ({ attacker, target, spell, shield }) => `${attacker} lanza ${spell}: ${shield} de ${target} lo detiene.`,
  "battle.spell.saved": (p, show) => `${lead(show.attack && dice.save(p))}${p.target} lo evita: ningún daño.`,
  "battle.spell.mark": ({ hero, target, spell }) => `¡${hero} lanza ${spell} sobre ${target}!`,
  "battle.spell.lingers": ({ spell }) => `¡${spell} sigue ahí!`,
  "battle.concentration.stays": (p, show) => `${lead(show.attack && dice.save(p))}${p.hero} mantiene ${p.spell}.`,
  "battle.runAway": ({ target, from, roll, bonus, dc }, show) =>
    `${lead(show.attack && roll !== undefined && bonus !== undefined && dc !== undefined && dice.save({ roll, bonus, dc }))}¡${target} huye de ${from} por un momento!`,
  "battle.runAway.saved": (p, show) => `${lead(show.attack && dice.save(p))}${p.target} no huye.`,
  "battle.runAway.strike": ({ attacker, target }) => `¡Reacción! ${attacker} golpea a ${target} mientras se aleja.`,
  "battle.concentration.end": ({ hero, spell, roll, bonus, dc }, show) =>
    `${lead(show.attack && roll !== undefined && bonus !== undefined && dc !== undefined && dice.save({ roll, bonus, dc }))}Se acaba ${spell} de ${hero}.`,
  "battle.spell.condition": (p, show, { condition }) =>
    `${lead(show.attack && dice.save(p))}${p.condition === "asleep" && !condition?.gain ? `${p.hero} duerme a ${p.target}.` : `El hechizo de ${p.hero} surte efecto. ${condition?.gain?.(p) ?? `¡${p.target} ${GAIN[p.condition] ?? `queda ${lower(condition?.name ?? p.condition)}`}!`}`}`,
  "battle.spell.resist": (p, show, { condition }) => `${lead(show.attack && dice.save(p))}${condition?.resist?.(p) ?? `¡${p.target} ${RESIST[p.condition] ?? `evita quedar ${lower(condition?.name ?? p.condition)}`}!`}`,
  "battle.condition.gain": (p, show, { condition }) =>
    `${lead(show.attack && dice.save(p))}${condition?.gain?.(p) ?? `¡${p.target} ${GAIN[p.condition] ?? `queda ${lower(condition?.name ?? p.condition)}`}!`}`,
  "battle.condition.start": (p, _, { condition }) => condition?.gain?.(p) ?? `¡${p.target} ${GAIN[p.condition] ?? `queda ${lower(condition?.name ?? p.condition)}`}!`,
  "battle.condition.resist": (p, show, { condition }) =>
    `${lead(show.attack && dice.save(p))}${condition?.resist?.(p) ?? `${p.target} ${RESIST[p.condition] ?? `evita quedar ${lower(condition?.name ?? p.condition)}`}.`}`,
  "battle.condition.end": (p, show, { condition }) =>
    `${lead(show.attack && typeof p.roll === "number" && typeof p.bonus === "number" && typeof p.dc === "number" && dice.save({ roll: p.roll, bonus: p.bonus, dc: p.dc }))}${condition?.end?.(p) ?? `${p.target} ${END[p.condition] ?? `ya no está ${lower(condition?.name ?? p.condition)}`}.`}`,
  "battle.condition.stays": (p, show, { condition }) =>
    `${lead(show.attack && dice.save(p))}${condition?.stays?.(p) ?? `${p.target} ${STAYS[p.condition] ?? `sigue ${lower(condition?.name ?? p.condition)}`}.`}`,
  "battle.condition.hurts": (p, show, { condition }) =>
    `${lead(show.damage && rolled(p.dice, p.diceRoll))}${condition?.hurts?.(p) ?? `${p.target} recibe ${p.damage} de daño por estar ${lower(condition?.name ?? p.condition)}.`}`,
  "battle.regenerates": ({ enemy, hp }) => `${enemy} regenera ${hp} PV.`,
  "battle.regeneratesMp": ({ enemy, mp }) => `${enemy} recupera ${mp} PM.`,
  "battle.burned": ({ enemy }) => `Las heridas de ${enemy} no se cierran este turno.`,
  "battle.weak": ({ enemy, damageType, damage }) => `¡${enemy} es débil al daño de tipo ${damageType.toLowerCase()}: ${damage} de daño!`,
  "battle.resists": ({ enemy, damageType, damage }) => `${enemy} resiste el daño de tipo ${damageType.toLowerCase()}: solo ${damage} de daño.`,
  "battle.immune": ({ enemy, damageType }) => `${enemy} es inmune al daño de tipo ${damageType.toLowerCase()}.`,
  "battle.absorbs": ({ enemy, damageType, damage }) => `¡${enemy} absorbe el daño de tipo ${damageType.toLowerCase()} y recupera ${damage} PV!`,
  "battle.spell.learned": ({ spell }) => `Aprendes un hechizo nuevo: ¡${spell}!`,
  "battle.paysHp": ({ hero, hp }) => `${hero} paga ${hp} PV.`,
  "battle.skill.heal": ({ hero, skill, hp, dice: d, diceRoll }, show) =>
    `${lead(show.healing && rolled(d, diceRoll))}${hero} usa ${skill} y recupera ${hp} PV.`,
  "battle.skill.surge": ({ hero }) => `¡${hero} saca fuerzas: una acción más este turno!`,
  "battle.skill.attacks": ({ hero, skill, count }) => `¡${hero} usa ${skill}: ${count === 1 ? "un ataque" : `${count} ataques`} más este turno!`,
  "battle.skill.hide": (p, show) => `${lead(show.check && dice.check(p))}${p.hero} se funde con las sombras.`,
  "battle.foundEnemy": (p, show) => `${lead(show.check && dice.check(p))}Encuentras a ${p.enemy}: ya no se esconde.`,
  "battle.found": (p, show) => `${lead(show.check && dice.check(p))}${p.hero} te encuentra: ya no te escondes.`,
  "battle.skill.hideFail": (p, show) => `${lead(show.check && dice.check(p))}${p.hero} no encuentra dónde esconderse.`,
  "battle.skill.aim": ({ hero }) => `${hero} respira hondo y apunta.`,
  "battle.skill.inspire": ({ hero, skill, dice: d }) => `${skill}: ${hero} guarda ${d} para la próxima tirada que falle.`,
  "battle.skill.inspired": ({ skill, more }) => `${skill}: ¡+${more} a la tirada!`,
  "battle.skill.shape": ({ hero, form }) => `¡${hero} se transforma en ${form}!`,
  "battle.skill.unshape": ({ hero }) => `${hero} recupera su forma.`,
  "battle.skill.quicken": ({ hero, skill }) => `${skill}: el próximo hechizo de ${hero} solo gasta la acción adicional.`,
  "battle.skill.tempHp": ({ hero, skill, hp }) => `${skill}: ${hero} tiene ${hp} PV temporales.`,
  "battle.skill.deflect": ({ hero, skill, attacker, less }) => `¡Reacción! ${hero} usa ${skill}: ${less} menos de daño de ${attacker}.`,
  "battle.skill.sendBack": ({ hero, target, left, spent }) => `¡${hero} se lo devuelve a ${target}!${left === undefined ? "" : ` (${spent}: quedan ${left})`}`,
  "battle.skill.harm": ({ hero, skill, target }) => `¡${hero} usa ${skill} contra ${target}!`,
  "battle.skill.mark": ({ hero, target }) => `${hero} marca a ${target} como presa.`,
  "battle.skill.dodge": ({ hero, attacker, share }) =>
    `¡Reacción! ${hero} amortigua el golpe de ${attacker}: ${share === 0.5 ? "mitad de daño" : `solo el ${Math.round(share * 100)}% del daño`}.`,
  "battle.skill.cut": ({ hero, skill, attacker, less, left }) => `¡Reacción! ${hero} usa ${skill}: -${less} a la tirada de ataque de ${attacker}${left === undefined ? "" : ` (quedan ${left})`}.`,
  "battle.reactions.on": () => "Usarás tus reacciones.",
  "battle.reactions.off": () => "Te guardarás las reacciones.",
  "battle.skill.second": ({ skill, hero, target }) => `${skill}: ${hero} ataca también a ${target}.`,
  "battle.skill.extra": ({ skill, target, damage, dice: d, diceRoll }, show) =>
    `${lead(show.damage && rolled(d, diceRoll))}${skill}: ${damage} de daño extra a ${target}.`,
  "battle.skill.graze": ({ skill, target, damage }) => `${skill}: el fallo aún hace ${damage} de daño a ${target}.`,
  "battle.skill.feed": ({ hero, skill, hp }) => `${skill}: ${hero} recupera ${hp} PV.`,
  "battle.extra": ({ target, damage, damageType, dice: d, diceRoll }, show) =>
    `${lead(show.damage && rolled(d, diceRoll))}Y ${damage} de daño de ${damageType.toLowerCase()} a ${target}.`,
  "battle.skill.learned": ({ skill }) => `Aprendes una habilidad nueva: ¡${skill}!`,
  "battle.fleeFailed": (p, show) => `${lead(show.flee && dice.flee(p))}¡No consigues escapar!`,
  "battle.flee.1": (p, show) => `${lead(show.flee && dice.flee(p))}Corres tan rápido como puedes...`,
  "battle.flee.2": () => "¡Has escapado!",
  "battle.victory": ({ enemy }) => `¡${enemy} ha sido derrotado!`,
  "battle.rewards": ({ xp, gold }) => `Ganas ${xp} XP y ${gold} de oro.`,
  "battle.drop": ({ enemy, item }) => `${enemy} deja algo atrás: ${item}. Está en tu bolsa.`,
  "battle.levelUp": ({ level, hp, mp }) => `¡Subes de nivel! Ahora eres nivel ${level}: +${hp} PV máximos${mp > 0 ? `, +${mp} PM máximos` : ""}.`,
  "battle.defeat.1": ({ enemy }) => `${enemy} era demasiado fuerte...`,
  "battle.defeat.group": () => "Eran demasiados...",
  "battle.defeat.2": ({ room }) => `Despiertas en ${room}, con toda tu salud.`,
  "battle.goldLost": ({ gold, total }) => `Tu bolsa pesa menos: has perdido ${gold} de oro. Total: ${total}`,

  "log.started": ({ hero, enemy }) => `Empieza el combate: ${hero} contra ${enemy}`,
  "log.fleeFailed": ({ hero, enemy }) => `${hero} no pudo huir de ${enemy}`,
  "log.fled": ({ hero, enemy }) => `${hero} huyó de ${enemy}`,
  "log.victory": ({ hero, enemy, xp, gold }) => `${hero} derrotó a ${enemy} (+${xp} XP, +${gold} de oro)`,
  "log.sparWon": ({ hero, enemy, xp }) => `${hero} ganó un combate de práctica contra ${enemy} (+${xp} XP)`,
  "log.sparLost": ({ hero, enemy }) => `${hero} perdió un combate de práctica contra ${enemy}`,
  "log.defeat": ({ hero, enemy, gold }) => `${enemy} derrotó a ${hero}${gold ? ` (-${gold} de oro)` : ""}`,

  "camp.broken": ({ turns }) => `Recoges el campamento tras ${turns} descanso${turns === 1 ? "" : "s"} y sigues adelante.`,
  "rest.start": ({ turn }) => `Descanso #${turn}: cierras los ojos...`,
  "rest.watch": (p, show) => (show.watch ? mark(dice.watch(p)) : ""),
  "rest.ambush.1": () => "¡Algo se cuela en tu campamento mientras duermes!",
  "rest.ambush.appears": ({ enemy }) => `¡Te ataca un ${enemy}!`,
  "rest.ambush.group": ({ enemies }) => `¡Te atacan: ${enemies}!`,
  "rest.heal": ({ hp, dice: d, diceRoll }, show) =>
    `${lead(show.healing && rolled(d, diceRoll))}Despiertas con energía y recuperas ${hp} PV.`,
  "rest.perfect": ({ hp }) => `Una noche perfecta. ${hp > 0 ? `Recuperas ${hp} PV y te sientes como nuevo.` : "Te sientes como nuevo."}`,
  "rest.mana": ({ mp, dice: d, diceRoll }, show) => `${lead(show.healing && rolled(d, diceRoll))}Tu mente se despeja: recuperas ${mp} PM.`,
  "rest.manaFull": ({ mp }) => `Tu magia se restaura por completo (+${mp} PM).`,
  "rest.notNeeded": () => "No te hace falta descansar. Ya tienes los PV al máximo.",

  "inventory.onlyInBattle": () => "Eso se lanza en combate; aquí no se usa.",
  "inventory.hpFull": () => "Ya tienes los PV al máximo.",
  "inventory.mpFull": () => "Ya tienes los PM al máximo.",
  "inventory.hpMpFull": () => "Ya tienes los PV y los PM al máximo.",
  "inventory.used": ({ item, hp, dice: d, diceRoll }, show) =>
    `${lead(show.healing && rolled(d, diceRoll))}Usas ${item} y recuperas ${hp} PV.`,
  "inventory.used.mp": ({ item, mp, mpDice, mpRoll }, show) => `${lead(show.healing && rolled(mpDice, mpRoll))}Usas ${item} y recuperas ${mp} PM.`,
  "inventory.used.both": (p, show) =>
    `${lead(show.healing && rolled(p.dice, p.diceRoll), show.healing && rolled(p.mpDice, p.mpRoll))}Usas ${p.item} y recuperas ${p.hp} PV y ${p.mp} PM.`,
  "inventory.equipped": ({ weapon, old }) => `Equipas ${weapon}. ${old} va a tu bolsa.`,
  "shop.sold": ({ item, price }) => `Vendes ${item} por ${price} de oro.`,
  "shop.bought": ({ item, price }) => `Compras ${item} por ${price} de oro.`,
};
