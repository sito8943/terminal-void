import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, EmptyState, NoResults } from "@sito/ui";
import { useState } from "react";
import { SearchField } from "@/shared/components";
import { useThings } from "@/features/things/hooks/useThings";
import { WORDS } from "@/lang";
import { addressOf, goTo, idsOf, isTable, type ThingTable, type ViewProps } from "@/shared/lib";
import { DeleteThingDialog } from "./DeleteThingDialog";
import { NewThingDialog } from "./NewThingDialog";
import { NewThingCard } from "./NewThingCard";
import { ThingCard } from "./ThingCard";
import { ThingDetail } from "./ThingDetail";
import { ThingPanel } from "./ThingPanel";
import { badgesOf, factsOf, groupsOf, portraitsOf, problemsOfThing, shapeOf } from "./utils";

/** The areas, the scenarios, the enemies, their skills, the items or the classes as cards, and the open one's form at the side. */
export function ThingsView({ project, view, item }: ViewProps) {
  const table = view as ThingTable;
  const actions = useThings(project, table);
  const [search, setSearch] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [deleting, setDeleting] = useState<string>();
  const words = WORDS.things;
  const { data } = project.editing;
  if (!isTable(data[table])) return <EmptyState title={words.broken(table)} />;

  const ids = idsOf(data[table]);
  const wanted = search.trim().toLowerCase();
  const isFound = (id: string) => `${id} ${actions.nameOf(id)}`.toLowerCase().includes(wanted);
  const found = groupsOf(project, table, actions.nameOf).map((group) => ({ ...group, ids: group.ids.filter(isFound) })).filter((group) => group.ids.length > 0);
  const selected = item !== undefined && ids.includes(item) ? item : undefined;
  const shape = shapeOf(table);
  // Without a search, the empty card to add one comes after the last of them: alone, when there are none yet.
  const newCard = wanted === "" && <NewThingCard label={words.new[table]} shape={shape} onClick={() => setIsAdding(true)} />;
  const open = (id?: string) => goTo(addressOf(table, id));
  const remove = async () => {
    if (deleting === undefined) return;
    setDeleting(undefined);
    if ((await actions.remove(deleting)) && deleting === selected) open();
  };

  // Those with a picture open in a page of their own; the others in the panel next to their cards.
  const isPage = selected !== undefined && shape !== "row";

  return (
    <div className="things">
      {isPage ? (
        <ThingDetail
          key={selected}
          id={selected}
          project={project}
          actions={actions}
          shape={shape}
          facts={factsOf(project, table, selected, actions.nameOf)}
          badges={badgesOf(project, table, selected)}
          portraits={portraitsOf(project, table, selected, actions.nameOf)}
          problems={problemsOfThing(project, table, selected).length}
          onDelete={() => setDeleting(selected)}
        />
      ) : (
        <div className="things__list">
          <div className="things__bar">
            <SearchField label={words.search[table]} value={search} onChange={setSearch} />
            <Button variant="submit" color="primary" type="button" onClick={() => setIsAdding(true)}>
              <FontAwesomeIcon icon={faPlus} />
              {words.new[table]}
            </Button>
          </div>
          {found.length === 0 && wanted !== "" && <NoResults message={words.noResults(search.trim())} clearLabel={WORDS.texts.clear} onClear={() => setSearch("")} />}
          {found.length === 0 && newCard && <div className="things__cards">{newCard}</div>}
          {found.map((group, at) => (
            <section key={group.title ?? table}>
              {group.title && <h2 className="things__kind">{group.title}</h2>}
              <div className="things__cards">
                {group.ids.map((id) => (
                  <ThingCard
                    key={id}
                    table={table}
                    shape={shape}
                    id={id}
                    name={actions.nameOf(id)}
                    facts={factsOf(project, table, id, actions.nameOf)}
                    badges={badgesOf(project, table, id)}
                    picture={portraitsOf(project, table, id, actions.nameOf).find((one) => one.picture)?.picture}
                    problems={problemsOfThing(project, table, id).length}
                    isOpen={id === selected}
                  />
                ))}
                {at === found.length - 1 && newCard}
              </div>
            </section>
          ))}
        </div>
      )}
      {selected !== undefined && !isPage && <ThingPanel key={selected} id={selected} project={project} actions={actions} onClose={() => open()} onDelete={() => setDeleting(selected)} />}
      {isAdding && (
        <NewThingDialog
          project={project}
          actions={actions}
          like={selected}
          onClose={() => setIsAdding(false)}
          onAdded={(id) => {
            setIsAdding(false);
            setSearch("");
            open(id);
          }}
        />
      )}
      {deleting !== undefined && <DeleteThingDialog id={deleting} project={project} actions={actions} onClose={() => setDeleting(undefined)} onConfirm={() => void remove()} />}
    </div>
  );
}
