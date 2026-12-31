import { faCheck, faDiceD20, faLayerGroup, faPlus, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, EmptyState, IconButton, NoResults, Tooltip } from "@sito/ui";
import { useEffect, useState } from "react";
import { SearchField } from "@/shared/components";
import { useThings } from "@/features/things/hooks/useThings";
import { WORDS } from "@/lang";
import { addressOf, goTo, idsOf, isSrdTable, isTable, OPTIONAL_TABLES, type ThingTable, type ViewProps } from "@/shared/lib";
import { DeleteThingDialog } from "./DeleteThingDialog";
import { ImportDialog } from "./ImportDialog";
import { MoveToGroupDialog } from "./MoveToGroupDialog";
import { NewThingDialog } from "./NewThingDialog";
import { NewThingCard } from "./NewThingCard";
import { ThingCard } from "./ThingCard";
import { ThingDetail } from "./ThingDetail";
import { ThingPanel } from "./ThingPanel";
import { cardOf, groupsOf, PAGE_TABLES, PICTURE_TABLES, portraitsOf, problemsOfThing, shapeOf } from "./utils";

/** The areas, the scenarios, the enemies, their skills, the items or the classes as cards, and the open one's form at the side. */
export function ThingsView({ project, view, item }: ViewProps) {
  const table = view as ThingTable;
  const actions = useThings(project, table);
  const [search, setSearch] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [deleting, setDeleting] = useState<string>();
  // Damage types picked to move into a group; undefined when not picking.
  const [picked, setPicked] = useState<readonly string[]>();
  const [isMoving, setIsMoving] = useState(false);
  const isPicking = picked !== undefined;
  // Escape stops picking.
  useEffect(() => {
    if (!isPicking) return;
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && !event.defaultPrevented && document.querySelector('[role="dialog"]') === null && setPicked(undefined);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isPicking]);
  const words = WORDS.things;
  const move = words.damageType.move;
  const { data } = project.editing;
  if (!isTable(data[table]) && !(data[table] === undefined && OPTIONAL_TABLES.includes(table))) return <EmptyState title={words.broken(table)} />;

  const ids = idsOf(data[table]);
  const wanted = search.trim().toLowerCase();
  const isFound = (id: string) => `${id} ${actions.nameOf(id)}`.toLowerCase().includes(wanted);
  const found = groupsOf(project, table, actions.nameOf).map((group) => ({ ...group, ids: group.ids.filter(isFound) })).filter((group) => group.ids.length > 0);
  const selected = item !== undefined && ids.includes(item) ? item : undefined;
  const shape = shapeOf(table);
  // Without a search, the empty card to add one comes after the last of them: alone, when there are none yet.
  const newCard = wanted === "" && !isPicking && <NewThingCard label={words.new[table]} shape={shape} onClick={() => setIsAdding(true)} />;
  const open = (id?: string) => goTo(addressOf(table, id));
  const remove = async () => {
    if (deleting === undefined) return;
    setDeleting(undefined);
    if ((await actions.remove(deleting)) && deleting === selected) open();
  };

  // Those that can have a picture (and quests) open in a page of their own; the others in the panel next to their cards.
  const isPage = selected !== undefined && PAGE_TABLES.includes(table);

  return (
    <div className="things">
      {isPage ? (
        <ThingDetail
          key={selected}
          id={selected}
          project={project}
          actions={actions}
          shape={shape}
          portraits={PICTURE_TABLES.includes(table) ? portraitsOf(project, table, selected, actions.nameOf) : []}
          onDelete={() => setDeleting(selected)}
        />
      ) : (
        <div className="things__list">
          <div className="things__bar">
            {isPicking ? (
              <>
                <p className="things__picking" aria-live="polite">
                  {move.picking(picked.length)}
                </p>
                <Tooltip label={move.cancel}>
                  <IconButton aria-label={move.cancel} color="error" type="button" icon={<FontAwesomeIcon icon={faXmark} />} onClick={() => setPicked(undefined)} />
                </Tooltip>
                <Tooltip label={move.confirm}>
                  <IconButton aria-label={move.confirm} color="primary" variant="submit" type="button" disabled={picked.length === 0} icon={<FontAwesomeIcon icon={faCheck} />} onClick={() => setIsMoving(true)} />
                </Tooltip>
              </>
            ) : (
              <>
                <SearchField label={words.search[table]} value={search} onChange={setSearch} />
                <Tooltip label={words.new[table]}>
                  <IconButton aria-label={words.new[table]} color="primary" variant="submit" type="button" icon={<FontAwesomeIcon icon={faPlus} />} onClick={() => setIsAdding(true)} />
                </Tooltip>
                {table === "damageTypes" && ids.length > 1 && (
                  <Button variant="outlined" color="primary" type="button" onClick={() => setPicked([])}>
                    <FontAwesomeIcon icon={faLayerGroup} />
                    {move.button}
                  </Button>
                )}
                {isSrdTable(table) && (
                  <Button variant="outlined" color="primary" type="button" onClick={() => setIsImporting(true)}>
                    <FontAwesomeIcon icon={faDiceD20} />
                    {words.srd.button}
                  </Button>
                )}
              </>
            )}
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
                    {...cardOf(project, table, id, actions.nameOf)}
                    picture={portraitsOf(project, table, id, actions.nameOf).find((one) => one.picture)?.picture}
                    problems={problemsOfThing(project, table, id).length}
                    isOpen={id === selected}
                    isPicked={isPicking ? picked.includes(id) : undefined}
                    onOpen={isPicking ? () => setPicked(picked.includes(id) ? picked.filter((one) => one !== id) : [...picked, id]) : undefined}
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
      {isMoving && picked !== undefined && (
        <MoveToGroupDialog
          project={project}
          actions={actions}
          types={picked}
          onClose={() => setIsMoving(false)}
          onMoved={() => {
            setIsMoving(false);
            setPicked(undefined);
          }}
        />
      )}
      {isImporting && isSrdTable(table) && <ImportDialog project={project} table={table} onClose={() => setIsImporting(false)} />}
      {deleting !== undefined && <DeleteThingDialog id={deleting} project={project} actions={actions} onClose={() => setDeleting(undefined)} onConfirm={() => void remove()} />}
    </div>
  );
}
