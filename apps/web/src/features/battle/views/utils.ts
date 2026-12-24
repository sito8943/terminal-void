import type { Action } from "@terminal-void/engine";
import type { BattleMenu, Option } from "@/shared/views/types";

/** An option that does an action; `echo` is what it says in the history when it is chosen. */
export const actOption = (label: string, action: Action, echo?: string): Option => ({ label, echo, effect: { kind: "action", action } });

/** An option that opens another battle menu. */
export const openMenu = (label: string, to: BattleMenu): Option => ({ label, effect: { kind: "battleMenu", menu: to } });

/** The same option, as it is typed: the full move when it has one. */
export const typedOption = (o: Option): Option => ({ ...o, label: o.echo ?? o.label });
