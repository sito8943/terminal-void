import type { ComponentType } from "react";
import type { ThingTable } from "@/lib";
import type { FormProps } from "@/views/ThingsView/types";
import { AreaForm } from "./AreaForm";
import { ClassForm } from "./ClassForm";
import { EnemyForm } from "./EnemyForm";
import { ItemForm } from "./ItemForm";
import { ScenarioForm } from "./ScenarioForm";
import { SkillForm } from "./SkillForm";

export const FORMS: Readonly<Record<ThingTable, ComponentType<FormProps>>> = { areas: AreaForm, scenarios: ScenarioForm, enemies: EnemyForm, enemySkills: SkillForm, items: ItemForm, classes: ClassForm };
