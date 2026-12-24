import type { ComponentType } from "react";
import type { ThingTable } from "@/lib";
import type { FormProps } from "@/views/ThingsView/types";
import { ClassForm } from "./ClassForm";
import { EnemyForm } from "./EnemyForm";
import { ItemForm } from "./ItemForm";
import { SkillForm } from "./SkillForm";

export const FORMS: Readonly<Record<ThingTable, ComponentType<FormProps>>> = { enemies: EnemyForm, enemySkills: SkillForm, items: ItemForm, classes: ClassForm };
