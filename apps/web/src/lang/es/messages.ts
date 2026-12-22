import { lead, mark, rolled } from "../format";
import { dice } from "./dice";
import type { MessageTexts } from "../types";

export const messages: MessageTexts = {
  "game.welcome": ({ hero, class: cls }) => `Bienvenido, ${hero}, ${cls}...`,
  "game.waiting": () => "El vacío de la terminal te estaba esperando.",
  "game.carry": ({ weapon, potions }) => `Llevas: ${weapon} y ${potions} pociones. Úsalas bien.`,
  "game.begins": () => "Tu aventura empieza ahora.",

  "error.noCharacter": () => "Aún no hay personaje. Empieza una partida nueva.",
  "error.inBattle": () => "¡No puedes hacer eso en mitad de un combate!",
  "error.notInBattle": () => "Aquí no hay nada contra lo que luchar.",
  "error.unknownClass": ({ class: cls }) => `Clase desconocida: ${cls}`,
  "error.nameEmpty": () => "Tu personaje necesita un nombre. ¡Venga, no seas tímido!",
  "error.nameShort": ({ min }) => `¡Muy corto! El nombre necesita al menos ${min} letras.`,
  "error.nameLetters": () => "El nombre solo puede tener letras y espacios. ¡Nada de símbolos raros!",
  "error.noSuchItem": () => "Ese objeto no está en tu bolsa.",
  "error.inCamp": () => "Estás acampado. Recoge el campamento primero.",
  "error.notCamping": () => "Primero tienes que acampar.",
  "error.notForSale": () => "La tienda no te vende eso.",
  "error.notEnoughGold": ({ price }) => `No tienes oro suficiente. Necesitas ${price} de oro.`,
  "error.noExit": () => "No puedes ir allí desde aquí.",
  "error.noTarget": () => "No hay ningún enemigo así al que atacar.",
  "error.alreadyShielded": () => "Ya tienes el escudo activo.",
  "error.alreadyAsleep": () => "Ese enemigo ya está dormido.",
  "error.unknownSkill": () => "No conoces esa habilidad.",
  "error.skillSpent": ({ skill }) => `Ya no te quedan usos de ${skill} en este combate.`,
  "error.sneakNotReady": () => "Para el ataque furtivo necesitas actuar primero o estar oculto.",
  "error.unknownSpell": () => "No conoces ese hechizo.",
  "error.notEnoughMana": ({ cost }) => `No tienes suficientes PM: necesitas ${cost}.`,

  "move.area": ({ area }) => `=== ${area} ===`,
  "move.scenario": ({ scenario }) => `--- ${scenario} ---`,
  "move.room": ({ room }) => `Llegas a ${room}.`,

  "explore.roll": (p, show) => (show.explore ? mark(dice.explore(p)) : ""),
  "explore.surprise.1": () => "¡Algo salta sobre ti desde la oscuridad!",
  "explore.surprise.appears": ({ enemy }) => `¡Un ${enemy} te embosca!`,
  "explore.surprise.group": ({ enemies }) => `¡${enemies} te emboscan!`,
  "explore.battle.1": () => "Una sombra se mueve entre las líneas de código...",
  "explore.battle.2": () => "Algo hostil te bloquea el paso.",
  "explore.battle.appears": ({ enemy }) => `¡Aparece un ${enemy}! ¡Prepárate para luchar!`,
  "explore.battle.group": ({ enemies }) => `¡Aparecen enemigos: ${enemies}! ¡Prepárate para luchar!`,
  "explore.treasure.1": () => "Tu pie golpea algo duro en el vacío...",
  "explore.treasure.2": () => "¡Es un cofre del tesoro escondido!",
  "explore.treasure.found": ({ gold, total, dice: d, diceRoll }, show) =>
    `${lead(show.treasure && rolled(d, diceRoll))}¡Encuentras ${gold} de oro! Total: ${total}`,
  "explore.nothing.1": () => "Caminas hacia el vacío de la terminal...",
  "explore.nothing.2": () => "El aire huele a circuitos quemados.",
  "explore.nothing.3": () => "No pasa nada. Por ahora.",

  "battle.initiative": (p, show) => (show.initiative ? mark(dice.initiative(p)) : ""),
  "battle.first": ({ name }) => `${name} actúa primero.`,
  "battle.first.group": () => "Los enemigos actúan primero.",
  "battle.hit": (p, show) =>
    `${lead(show.attack && dice.attack(p), show.dodge && dice.dodge(p), show.damage && rolled(p.dice, p.diceRoll))}${p.attacker} golpea a ${p.target}: ${p.damage} de daño.`,
  "battle.crit": (p, show) =>
    `${lead(show.attack && dice.attack(p), show.damage && rolled(p.dice, p.diceRoll))}¡Golpe crítico! ${p.attacker} golpea a ${p.target}: ${p.damage} de daño.`,
  "battle.miss": (p, show) => `${lead(show.attack && dice.attack(p))}¡${p.attacker} falla!`,
  "battle.dodge": (p, show) =>
    `${lead(show.attack && dice.attack(p), show.dodge && dice.dodge(p))}¡${p.target} esquiva el ataque de ${p.attacker}!`,
  "battle.potion": ({ hero, item, hp, dice: d, diceRoll }, show) =>
    `${lead(show.healing && rolled(d, diceRoll))}${hero} usa ${item} y recupera ${hp} PV.`,
  "battle.noPotions": () => "¡No te quedan pociones!",
  "battle.spell.hit": (p, show) => `${lead(show.damage && rolled(p.dice, p.diceRoll))}${p.attacker} lanza ${p.spell} contra ${p.target}: ${p.damage} de daño.`,
  "battle.spell.heal": ({ hero, spell, hp, dice: d, diceRoll }, show) =>
    `${lead(show.healing && rolled(d, diceRoll))}${hero} lanza ${spell} y recupera ${hp} PV.`,
  "battle.spell.shield": ({ hero, defense }) => `${hero} alza un escudo mágico: +${defense} DEF esta ronda.`,
  "battle.spell.sleep": (p, show) => `${lead(show.attack && dice.sleep(p))}${p.hero} duerme a ${p.target}.`,
  "battle.spell.resist": (p, show) => `${lead(show.attack && dice.sleep(p))}¡${p.target} resiste el sueño!`,
  "battle.asleep": ({ enemy }) => `${enemy} duerme profundamente.`,
  "battle.wakes": ({ enemy }) => `¡${enemy} se despierta!`,
  "battle.regenerates": ({ enemy, hp }) => `${enemy} regenera ${hp} PV.`,
  "battle.spell.learned": ({ spell }) => `Aprendes un hechizo nuevo: ¡${spell}!`,
  "battle.skill.use": ({ hero, skill }) => `¡${hero} usa ${skill}!`,
  "battle.skill.heal": ({ hero, skill, hp, dice: d, diceRoll }, show) =>
    `${lead(show.healing && rolled(d, diceRoll))}${hero} usa ${skill} y recupera ${hp} PV.`,
  "battle.skill.hide": ({ hero }) => `${hero} se funde con las sombras.`,
  "battle.skill.mark": ({ hero, target }) => `${hero} marca a ${target} como presa.`,
  "battle.skill.extra": ({ skill, target, damage, dice: d, diceRoll }, show) =>
    `${lead(show.damage && rolled(d, diceRoll))}${skill}: ${damage} de daño extra a ${target}.`,
  "battle.fleeFailed": (p, show) => `${lead(show.flee && dice.flee(p))}¡No consigues escapar!`,
  "battle.flee.1": (p, show) => `${lead(show.flee && dice.flee(p))}Corres tan rápido como puedes...`,
  "battle.flee.2": () => "¡Has escapado!",
  "battle.victory": ({ enemy }) => `¡${enemy} ha sido derrotado!`,
  "battle.rewards": ({ xp, gold }) => `Ganas ${xp} XP y ${gold} de oro.`,
  "battle.levelUp": ({ level }) => `¡Subes de nivel! Ahora eres nivel ${level}.`,
  "battle.defeat.1": ({ enemy }) => `${enemy} era demasiado fuerte...`,
  "battle.defeat.group": () => "Eran demasiados...",
  "battle.defeat.2": ({ room }) => `Despiertas en ${room}, totalmente curado.`,
  "battle.goldLost": ({ gold, total }) => `Tu bolsa pesa menos: has perdido ${gold} de oro. Total: ${total}`,

  "log.started": ({ hero, enemy, level }) => `Combate: ${hero} contra ${enemy} (nivel ${level})`,
  "log.fleeFailed": ({ hero, enemy }) => `${hero} no pudo huir de ${enemy}`,
  "log.fled": ({ hero, enemy }) => `${hero} huyó de ${enemy}`,
  "log.victory": ({ hero, enemy, xp, gold }) => `${hero} derrotó a ${enemy} (+${xp} XP, +${gold} de oro)`,
  "log.defeat": ({ hero, enemy, gold }) => `${hero} fue derrotado por ${enemy}${gold ? ` (-${gold} de oro)` : ""}`,

  "camp.made": () => "Montas el campamento. El fuego crepita en el vacío.",
  "camp.broken": ({ turns }) => `Recoges el campamento tras ${turns} descanso${turns === 1 ? "" : "s"} y sigues adelante.`,
  "rest.start": ({ turn }) => `Descanso #${turn}: cierras los ojos...`,
  "rest.watch": (p, show) => (show.watch ? mark(dice.watch(p)) : ""),
  "rest.ambush.1": () => "¡Algo se cuela en tu campamento mientras duermes!",
  "rest.ambush.appears": ({ enemy }) => `¡Te ataca un ${enemy}!`,
  "rest.ambush.group": ({ enemies }) => `¡Te atacan: ${enemies}!`,
  "rest.heal": ({ hp, dice: d, diceRoll }, show) =>
    `${lead(show.healing && rolled(d, diceRoll))}Despiertas descansado y recuperas ${hp} PV.`,
  "rest.perfect": ({ hp }) => `Una noche perfecta. ${hp > 0 ? `Recuperas ${hp} PV y te sientes como nuevo.` : "Te sientes como nuevo."}`,
  "rest.mana": ({ mp, dice: d, diceRoll }, show) => `${lead(show.healing && rolled(d, diceRoll))}Tu mente se despeja: recuperas ${mp} PM.`,
  "rest.manaFull": ({ mp }) => `Tu magia se restaura por completo (+${mp} PM).`,
  "rest.notNeeded": () => "No estás cansado. Ya tienes los PV al máximo.",

  "inventory.hpFull": () => "Ya tienes los PV al máximo.",
  "inventory.used": ({ item, hp, dice: d, diceRoll }, show) =>
    `${lead(show.healing && rolled(d, diceRoll))}Usas ${item} y recuperas ${hp} PV.`,
  "shop.bought": ({ item, price }) => `Compras ${item} por ${price} de oro.`,
};
