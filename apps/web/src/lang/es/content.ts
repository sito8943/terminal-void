import type { ContentTexts } from "../types";

export const content: ContentTexts = {
  enemies: { slime: "Limo", goblin: "Goblin", wolf: "Lobo", orc: "Orco", skeleton: "Esqueleto", ghoul: "Necrófago", ogre: "Ogro", troll: "Trol" },
  weapons: {
    unarmed: "Desarmado",
    dagger: "Daga",
    sword: "Espada",
    bow: "Arco",
    staff: "Bastón",
    axe: "Hacha",
    war_hammer: "Martillo de guerra",
    rusty_knife: "Cuchillo oxidado",
    claws: "Garras",
    greatclub: "Garrote enorme",
    longbow: "Arco largo",
    crossbow: "Ballesta",
    twin_daggers: "Dagas gemelas",
    shadow_blade: "Hoja sombría",
    ember_staff: "Bastón de ascuas",
    void_staff: "Bastón del vacío",
  },
  spells: {
    firebolt: { name: "Rayo de fuego", description: (dice) => `${dice} de daño a un enemigo; nunca falla. Fuego: impide regenerarse un turno` },
    magic_missile: { name: "Proyectil mágico", description: (dice) => `3 dardos de ${dice} de daño a enemigos al azar; nunca fallan` },
    shield: { name: "Escudo", description: () => "+5 DEF esta ronda; no gasta el turno" },
    mend: { name: "Curar", description: (dice) => `recupera ${dice} PV` },
    sleep: { name: "Dormir", description: () => "puede dormir a un enemigo 2 turnos; el daño lo despierta" },
    burning_hands: { name: "Manos ardientes", description: (dice) => `${dice} de daño a los dos primeros enemigos; nunca falla. Fuego: impide regenerarse un turno` },
    chain_lightning: { name: "Cadena de rayos", description: (dice) => `${dice} de daño a todos los enemigos; nunca falla` },
  },
  skills: {
    second_wind: { name: "Segundo aliento", description: "recuperas algunos PV sin perder el turno" },
    action_surge: { name: "Oleada de acción", description: "atacas y golpeas otra vez con la mitad de daño" },
    hunters_mark: { name: "Marca del cazador", description: "marcas a un enemigo: tus golpes le hacen daño extra; no gasta el turno" },
    volley: { name: "Andanada", description: "disparas a todos los enemigos con el 80% del daño" },
    sneak_attack: { name: "Ataque furtivo", description: "daño extra; necesitas actuar primero o estar oculto" },
    hide: { name: "Esconderse", description: "es mucho más difícil darte y tu próximo ataque es crítico si no falla" },
  },
  items: { potion: { name: "Poción", description: "Restaura 4d6+16 PV." } },
  areas: { boot_sector: "Sector de Arranque", deep_net: "Red Profunda", kernel_abyss: "Abismo del Kernel" },
  scenarios: {
    cold_start: "Arranque en Frío",
    memory_banks: "Bancos de Memoria",
    dead_links: "Enlaces Muertos",
    null_cathedral: "Catedral Nula",
    ring_zero: "Anillo Cero",
    panic_pits: "Fosas del Pánico",
  },
  rooms: {
    edge_of_void: {
      name: "Borde del Vacío",
      description: "Un cursor parpadea sobre la nada. Aquí despierta cada héroe.",
    },
    prompt_plaza: {
      name: "Plaza del Prompt",
      description: "Una plaza vacía de glifos verdes que espera un comando que nunca llega.",
    },
    bios_hall: { name: "Salón de la BIOS", description: "Ajustes antiguos tallados en piedra. Nadie recuerda la contraseña." },
    stack_ruins: { name: "Ruinas de la Pila", description: "Marcos apilados sobre marcos. El de arriba cruje cuando lo pisas." },
    heap_wastes: { name: "Páramo del Heap", description: "Asignaciones perdidas se mueven como dunas. Aquí nada se liberó jamás." },
    cache_shrine: {
      name: "Santuario de Caché",
      description: "Luz tibia. Todo resulta familiar, como si ya hubieras estado aquí.",
    },
    broken_bridge: {
      name: "Puente Roto",
      description: "Un cartel cuelga de la baranda: 404. El otro lado sigue ahí. Casi entero.",
    },
    link_rot_marsh: {
      name: "Ciénaga de Enlaces Podridos",
      description: "Hipervínculos muertos se pudren en el agua, todavía subrayados.",
    },
    echo_server: { name: "Servidor de Eco", description: "Todo lo que dices vuelve. A veces antes de que lo digas." },
    null_nave: { name: "Nave Nula", description: "Bancos de nada miran a un altar de nada. El silencio pesa." },
    daemon_crypt: {
      name: "Cripta de los Daemons",
      description: "Procesos viejos duermen aquí. Algunos aún escuchan en sus puertos.",
    },
    root_altar: {
      name: "Altar de Root",
      description: "Un único prompt brilla en la oscuridad: #. Quien llegue aquí puede hacerlo todo.",
    },
    syscall_gate: {
      name: "Puerta de Syscall",
      description: "El altar se abre a una escalera negra. Abajo nada pide permiso. Un héroe débil debería volver atrás.",
    },
    interrupt_hall: {
      name: "Salón de Interrupciones",
      description: "Suenan campanas sin orden. Cada una significa que algo, en algún lugar, tuvo que parar.",
    },
    scheduler_wheel: {
      name: "Rueda del Planificador",
      description: "Una rueda enorme reparte a cada uno su porción de tiempo. La tuya se acorta.",
    },
    zombie_pens: {
      name: "Corrales de Zombis",
      description: "Procesos terminados esperan tras las rejas a un padre que nunca llega.",
    },
    core_dump: {
      name: "Volcado de Memoria",
      description: "Todo lo que alguna vez falló acabó aquí. El montón aún está tibio.",
    },
    panic_throne: {
      name: "Trono del Pánico",
      description: "Un trono vacío y una línea tallada encima: not syncing.",
    },
  },
  classes: { warrior: "Guerrero", hunter: "Cazador", rogue: "Pícaro", mage: "Mago" },
};
