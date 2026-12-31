import type { ComponentType } from "react";
import { WORDS } from "@/lang";
import type { ThingTable } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { StatForm } from "./StatForm";
import { CheckForm } from "./CheckForm";
import { AreaForm } from "./AreaForm";
import { ClassForm } from "./ClassForm";
import { ConditionForm } from "./ConditionForm";
import { DamageTypeForm } from "./DamageTypeForm";
import { EnemyForm } from "./EnemyForm";
import { EnemyTypeForm } from "./EnemyTypeForm";
import { GenderForm } from "./GenderForm";
import { ItemForm } from "./ItemForm";
import { NpcForm } from "./NpcForm";
import { QuestForm } from "./QuestForm";
import { RaceForm } from "./RaceForm";
import { ScenarioForm } from "./ScenarioForm";
import { SkillForm } from "./SkillForm";
import { SpellForm } from "./SpellForm";

export const FORMS: Readonly<Record<ThingTable, ComponentType<FormProps & { part?: string }>>> = { areas: AreaForm, scenarios: ScenarioForm, npcs: NpcForm, quests: QuestForm, enemies: EnemyForm, skills: SkillForm, spells: SpellForm, items: ItemForm, classes: ClassForm, races: RaceForm, genders: GenderForm, stats: StatForm, checks: CheckForm, damageTypes: DamageTypeForm, enemyTypes: EnemyTypeForm, conditions: ConditionForm };

/** The tabs of a thing's own page, in order (those of its words): the first one also has its texts. */
export const PARTS: Partial<Readonly<Record<ThingTable, readonly string[]>>> = Object.fromEntries(Object.entries(WORDS.things.parts).map(([table, parts]) => [table, Object.keys(parts)]));
