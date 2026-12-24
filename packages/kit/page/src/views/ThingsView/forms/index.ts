import type { ComponentType } from "react";
import type { ThingTable } from "../../../lib";
import type { FormProps } from "../types";
import { ClassForm } from "./ClassForm";
import { EnemyForm } from "./EnemyForm";
import { ItemForm } from "./ItemForm";

export const FORMS: Readonly<Record<ThingTable, ComponentType<FormProps>>> = { enemies: EnemyForm, items: ItemForm, classes: ClassForm };
