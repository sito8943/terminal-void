import { diceLead, diceText } from "../format";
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

  "explore.roll": ({ roll }) => `🎲 Tirada de exploración: ${roll}`,
  "explore.surprise.1": () => "¡Algo salta sobre ti desde la oscuridad!",
  "explore.surprise.appears": ({ enemy }) => `¡Un ${enemy} te embosca!`,
  "explore.battle.1": () => "Una sombra se mueve entre las líneas de código...",
  "explore.battle.2": () => "Algo hostil te bloquea el paso.",
  "explore.battle.appears": ({ enemy }) => `¡Aparece un ${enemy}! ¡Prepárate para luchar!`,
  "explore.treasure.1": () => "Tu pie golpea algo duro en el vacío...",
  "explore.treasure.2": () => "¡Es un cofre del tesoro escondido!",
  "explore.treasure.found": ({ gold, total }) => `¡Encuentras ${gold} de oro! Total: ${total}`,
  "explore.nothing.1": () => "Caminas hacia el vacío de la terminal...",
  "explore.nothing.2": () => "El aire huele a circuitos quemados.",
  "explore.nothing.3": () => "No pasa nada. Por ahora.",

  "battle.initiative": ({ hero, heroRoll, enemy, enemyRoll }) =>
    `🎲 Iniciativa: ${hero} ${heroRoll} contra ${enemy} ${enemyRoll}`,
  "battle.first": ({ name }) => `${name} actúa primero.`,
  "battle.hit": ({ attacker, target, damage, roll, dice, diceRoll }) =>
    `🎲 ${roll}${diceText(dice, diceRoll)} · ${attacker} golpea a ${target}: ${damage} de daño.`,
  "battle.crit": ({ attacker, target, damage, roll, dice, diceRoll }) =>
    `🎲 ${roll}${diceText(dice, diceRoll)} · ¡Golpe crítico! ${attacker} golpea a ${target}: ${damage} de daño.`,
  "battle.miss": ({ attacker, roll }) => `🎲 ${roll} · ¡${attacker} falla!`,
  "battle.dodge": ({ attacker, target, roll }) => `🎲 ${roll} · ¡${target} esquiva el ataque de ${attacker}!`,
  "battle.potion": ({ hero, item, hp, dice, diceRoll }) =>
    `${diceLead(dice, diceRoll)}${hero} usa ${item} y recupera ${hp} PV.`,
  "battle.noPotions": () => "¡No te quedan pociones!",
  "battle.fleeFailed": ({ roll }) => `🎲 ${roll} · ¡No consigues escapar!`,
  "battle.flee.1": ({ roll }) => `🎲 ${roll} · Corres tan rápido como puedes...`,
  "battle.flee.2": () => "¡Has escapado!",
  "battle.victory": ({ enemy }) => `¡${enemy} ha sido derrotado!`,
  "battle.rewards": ({ xp, gold }) => `Ganas ${xp} XP y ${gold} de oro.`,
  "battle.levelUp": ({ level }) => `¡Subes de nivel! Ahora eres nivel ${level}.`,
  "battle.defeat.1": ({ enemy }) => `${enemy} era demasiado fuerte...`,
  "battle.defeat.2": () => "Despiertas al borde del vacío, totalmente curado.",

  "log.started": ({ hero, enemy, level }) => `Combate: ${hero} contra ${enemy} (nivel ${level})`,
  "log.fleeFailed": ({ hero, enemy }) => `${hero} no pudo huir de ${enemy}`,
  "log.fled": ({ hero, enemy }) => `${hero} huyó de ${enemy}`,
  "log.victory": ({ hero, enemy, xp, gold }) => `${hero} derrotó a ${enemy} (+${xp} XP, +${gold} de oro)`,
  "log.defeat": ({ hero, enemy }) => `${hero} fue derrotado por ${enemy}`,

  "camp.made": () => "Montas el campamento. El fuego crepita en el vacío.",
  "camp.broken": ({ turns }) => `Recoges el campamento tras ${turns} descanso${turns === 1 ? "" : "s"} y sigues adelante.`,
  "rest.start": ({ turn }) => `Descanso #${turn}: cierras los ojos...`,
  "rest.watch": ({ roll, ambushMax }) => `🎲 Tirada de guardia: ${roll} (emboscada con 1–${ambushMax})`,
  "rest.ambush.1": () => "¡Algo se cuela en tu campamento mientras duermes!",
  "rest.ambush.appears": ({ enemy }) => `¡Te ataca un ${enemy}!`,
  "rest.heal": ({ hp, dice, diceRoll }) => `${diceLead(dice, diceRoll)}Despiertas descansado y recuperas ${hp} PV.`,
  "rest.perfect": ({ hp }) => `Una noche perfecta. Recuperas ${hp} PV y te sientes como nuevo.`,
  "rest.notNeeded": () => "No estás cansado. Ya tienes los PV al máximo.",

  "inventory.hpFull": () => "Ya tienes los PV al máximo.",
  "inventory.used": ({ item, hp, dice, diceRoll }) =>
    `${diceLead(dice, diceRoll)}Usas ${item} y recuperas ${hp} PV.`,
  "shop.bought": ({ item, price }) => `Compras ${item} por ${price} de oro.`,
};
