import type { ComponentType } from "react";
import type { ThingTable } from "../../../lib";
import type { FormProps } from "../types";
import { ClassForm } from "./ClassForm";
import { EnemyForm } from "./EnemyForm";
import { ItemForm } from "./ItemForm";
import { WeaponForm } from "./WeaponForm";

export const FORMS: Readonly<Record<ThingTable, ComponentType<FormProps>>> = { enemies: EnemyForm, weapons: WeaponForm, items: ItemForm, classes: ClassForm };
