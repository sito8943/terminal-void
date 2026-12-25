import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconButton } from "@sito/ui";
import { FieldGroup, Link } from "@/shared/components";
import { WORDS } from "@/lang";
import { addressOf, type ThingTable } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { portraitsOf } from "@/features/things/ThingsView/utils";

export interface UsersGroup {
  label: string;
  table: ThingTable;
  ids: readonly string[];
  /** A short line under each name, like the chance an enemy leaves an item. */
  detailOf?: (id: string) => string | undefined;
}

type CardsProps = Pick<FormProps, "project" | "actions"> & {
  groups: readonly UsersGroup[];
  /** With it, each card has a ✕ that takes it out. */
  onRemove?: (id: string) => void;
  removeLabel?: (name: string) => string;
};

/** What uses a thing, as small cards with the picture of each (its first letter until there is one), by table. */
export function UsedBy(props: CardsProps) {
  const words = WORDS.things.damageType;
  return (
    <FieldGroup label={words.usedBy}>
      {props.groups.every(({ ids }) => ids.length === 0) && <p className="hint">{words.noUsers}</p>}
      <ThingLinks {...props} />
    </FieldGroup>
  );
}

/** The groups that have something, each with its label and its cards. */
export function ThingLinks({ groups, project, actions, onRemove, removeLabel }: CardsProps) {
  return (
    <>
      {groups.filter(({ ids }) => ids.length > 0).map(({ label, table, ids, detailOf }) => (
        <div key={table} className="users">
          {label && <p className="hint">{label}</p>}
          <div className="users__cards">
            {ids.map((one) => {
              const name = actions.nameOf(one, table);
              const picture = portraitsOf(project, table, one, actions.nameOf).find((portrait) => portrait.picture)?.picture;
              const card = (
                <Link key={one} className="user" href={addressOf(table, one)}>
                  <span className="user__picture" aria-hidden="true">
                    {picture ? <img src={picture} alt="" loading="lazy" /> : name.charAt(0).toUpperCase()}
                  </span>
                  <span className="user__text">
                    <span className="user__name">{name}</span>
                    {detailOf?.(one) && <span className="user__detail">{detailOf(one)}</span>}
                  </span>
                </Link>
              );
              if (!onRemove) return card;
              const removeText = removeLabel?.(name) ?? name;
              return (
                <div key={one} className="user-removable">
                  {card}
                  <span className="user-removable__remove">
                    <IconButton size="sm" aria-label={removeText} title={removeText} icon={<FontAwesomeIcon icon={faXmark} />} onClick={() => onRemove(one)} />
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </>
  );
}
