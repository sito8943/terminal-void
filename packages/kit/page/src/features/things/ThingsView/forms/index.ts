import type { ComponentType } from "react";
import type { ThingTable } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { AreaForm } from "./AreaForm";
import { ClassForm } from "./ClassForm";
import { DamageTypeForm } from "./DamageTypeForm";
import { EnemyForm } from "./EnemyForm";
import { EnemyTypeForm } from "./EnemyTypeForm";
import { ItemForm } from "./ItemForm";
import { RaceForm } from "./RaceForm";
import { ScenarioForm } from "./ScenarioForm";
import { SkillForm } from "./SkillForm";
import { SpellForm } from "./SpellForm";

export const FORMS: Readonly<Record<ThingTable, ComponentType<FormProps>>> = { areas: AreaForm, scenarios: ScenarioForm, enemies: EnemyForm, skills: SkillForm, spells: SpellForm, items: ItemForm, classes: ClassForm, races: RaceForm, damageTypes: DamageTypeForm, enemyTypes: EnemyTypeForm };
