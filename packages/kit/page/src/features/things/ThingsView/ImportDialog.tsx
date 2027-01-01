import { faCircleInfo, faList, faTableCellsLarge } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, Dialog, IconButton, Tooltip } from "@sito/ui";
import { importOf, needKey, PACK, type Entry, type Picked, type SrdTable } from "@terminal-void/srd";
import { useMemo, useState } from "react";
import { AutocompleteField, CLOSE_ICON, SearchField, SelectField } from "@/shared/components";
import { useStudio } from "@/shared/hooks";
import { useChange } from "@/shared/hooks/useChange";
import { WORDS } from "@/lang";
import { haveOf, importEdits, srdLang, type Project } from "@/shared/lib";

interface ImportDialogProps {
  project: Project;
  table: SrdTable;
  onClose: () => void;
}

const ALL = "";
/** Challenge ratings, in bands the picker filters by. */
const BANDS: readonly (readonly [string, number, number])[] = [
  ["0-1", 0, 1],
  ["2-4", 2, 4],
  ["5-10", 5, 10],
  ["11-30", 11, 30],
];

const nameOf = ({ text, id }: Entry) => (typeof text === "string" ? text : (text.name ?? id));
const crOf = (cr: number) => (cr > 0 && cr < 1 ? `1/${Math.round(1 / cr)}` : String(cr));

/** What the picker says of one besides its name. */
function aboutOf({ tags }: Entry): string {
  const words = WORDS.things.srd;
  return [tags.cr === undefined ? undefined : words.cr(crOf(tags.cr)), tags.type && (words.kinds[tags.type] ?? tags.type), tags.level === undefined ? undefined : words.level(tags.level)].filter(Boolean).join(" · ");
}

/** Where to read more of it: D&D Beyond's search, by its name. */
const pageOf = (entry: Entry) => `https://www.dndbeyond.com/search?q=${encodeURIComponent(nameOf(entry))}`;

/** One of the SRD in a few lines: its picture, what it is, what it leaves out, and its page on D&D Beyond. */
function EntryInfo({ entry, onClose }: { entry: Entry; onClose: () => void }) {
  const words = WORDS.things.srd;
  const { openLink } = useStudio();
  return (
    <Dialog open title={nameOf(entry)} closeLabel={WORDS.close} closeIcon={CLOSE_ICON} onClose={onClose}>
      <div className="form srd-info">
        {entry.picture && <img className="srd-info__picture" src={entry.picture} alt="" loading="lazy" />}
        {aboutOf(entry) && <p className="hint">{aboutOf(entry)}</p>}
        <p>{entry.brief}</p>
        {entry.cut.length > 0 && <p className="hint">{words.leavesOut(entry.cut)}</p>}
        <a
          href={pageOf(entry)}
          target="_blank"
          rel="noreferrer"
          onClick={(event) => {
            event.preventDefault();
            openLink(pageOf(entry));
          }}
        >
          {words.page}
        </a>
      </div>
    </Dialog>
  );
}

interface AlsoAddsProps {
  extras: readonly Picked[];
  leftOut: readonly Picked[];
  onToggle: (one: Picked) => void;
}

/** What comes along with the ones picked, highlighted: each can be unticked unless something can't do without it. */
function AlsoAdds({ extras, leftOut, onToggle }: AlsoAddsProps) {
  const words = WORDS.things.srd;
  const coming = extras.filter((one) => !leftOut.includes(one));
  const counts = [...Map.groupBy(coming, ({ table }) => table)].map(([from, all]) => `${all.length} ${all.length === 1 ? WORDS.things.one[from] : (WORDS.views[from] ?? from).toLowerCase()}`);
  return (
    <fieldset className="srd__extras">
      <legend>
        {words.alsoAdds}
        {counts.length > 0 && <span className="srd__extras-count">{words.summary(counts)}</span>}
      </legend>
      <p className="hint">{words.alsoAddsInfo}</p>
      <ul className="srd__chips">
        {extras.map((one) => {
          const name = nameOf(one.entry);
          const isIn = !leftOut.includes(one);
          return (
            <li key={`${one.table} ${one.entry.id}`}>
              <label className={isIn ? "srd__chip srd__chip--in" : "srd__chip"} title={one.isOptional ? words.optional(name) : words.locked(name)}>
                <input type="checkbox" checked={isIn} disabled={!one.isOptional} onChange={() => onToggle(one)} />
                {isIn && <span className="srd__new">{words.newOne}</span>}
                <span>{name}</span>
                <span className="srd__chip-table">{WORDS.things.one[one.table]}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

/** Things of the D&D SRD to pick, with what each leaves out and what else comes with them; added as one change. */
export function ImportDialog({ project, table, onClose }: ImportDialogProps) {
  const words = WORDS.things.srd;
  const change = useChange();
  const have = useMemo(() => haveOf(project), [project]);
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState(ALL);
  const [band, setBand] = useState(ALL);
  const [cls, setCls] = useState(ALL);
  const [level, setLevel] = useState(ALL);
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [saving, setSaving] = useState(false);
  const [isGrid, setIsGrid] = useState(false);
  const [info, setInfo] = useState<Entry>();
  // What the maker unticked of what comes along: keys like "conditions prone".
  const [leftOut, setLeftOut] = useState<readonly string[]>([]);
  const entries = PACK[table];
  // The grid is for pictures: only where they have some.
  const hasPictures = entries.some(({ picture }) => picture !== undefined);
  const asGrid = hasPictures && isGrid;
  const isThere = (id: string) => have.ids[table]?.includes(id) === true;
  const kinds = [...new Set(entries.flatMap(({ tags }) => (tags.type ? [tags.type] : [])))].toSorted();
  const range = BANDS.find(([value]) => value === band);
  // Spells: the classes that cast them and their levels.
  const classes = [...new Set(entries.flatMap(({ tags }) => tags.classes ?? []))].toSorted();
  const levels = table === "spells" ? [...new Set(entries.flatMap(({ tags }) => (tags.level === undefined ? [] : [tags.level])))].toSorted((a, b) => a - b) : [];
  const wanted = search.trim().toLowerCase();
  const shown = entries
    .filter((entry) => `${entry.id} ${nameOf(entry)}`.toLowerCase().includes(wanted))
    .filter(({ tags }) => kind === ALL || tags.type === kind)
    .filter(({ tags }) => !range || (tags.cr !== undefined && tags.cr >= range[1] && tags.cr <= range[2]))
    .filter(({ tags }) => cls === ALL || tags.classes?.includes(cls) === true)
    .filter(({ tags }) => level === ALL || String(tags.level) === level)
    .toSorted((a, b) => (a.tags.cr ?? a.tags.level ?? 0) - (b.tags.cr ?? b.tags.level ?? 0) || nameOf(a).localeCompare(nameOf(b)));
  const imported = importOf(PACK, have, picked.map((id) => ({ table, id })), leftOut);
  const needed = imported.entries.filter(({ isNeeded }) => isNeeded);
  // Each thing that comes along once, in or left out, in the order of the tables.
  const extras = [...needed, ...imported.leftOut];
  const toggleExtra = (one: Picked) => {
    const key = needKey({ table: one.table, id: one.entry.id });
    setLeftOut((all) => (all.includes(key) ? all.filter((other) => other !== key) : [...all, key]));
  };
  const lang = srdLang(project);

  // "Pick all" takes those shown that the game doesn't have yet.
  const free = shown.filter(({ id }) => !isThere(id)).map(({ id }) => id);
  const pickedShown = free.filter((id) => picked.includes(id)).length;
  const isAll = free.length > 0 && pickedShown === free.length;
  const pickAll = () => setPicked((all) => (isAll ? all.filter((id) => !free.includes(id)) : [...new Set([...all, ...free])]));

  const toggle = (id: string) => setPicked((all) => (all.includes(id) ? all.filter((one) => one !== id) : [...all, id]));
  const add = async () => {
    if (saving || picked.length === 0) return;
    setSaving(true);
    const isDone = await change(importEdits(project, imported), words.done(picked.length, needed.length), { tell: true });
    setSaving(false);
    if (isDone) onClose();
  };

  return (
    <>
    <Dialog
      open
      title={words.title(WORDS.views[table])}
      closeLabel={WORDS.close}
      closeIcon={CLOSE_ICON}
      className="srd-dialog"
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        return add();
      }}
    >
      <div className="form srd">
        <p className="hint">{words.intro}</p>
        <div className="srd__filters">
          <SearchField label={words.search} value={search} onChange={setSearch} />
          {kinds.length > 1 && <SelectField label={words.kind} data-key="kind" value={kind} options={[{ value: ALL, label: words.all }, ...kinds.map((value) => ({ value, label: words.kinds[value] ?? value }))]} onChange={setKind} />}
          {hasPictures && (
            <div className="srd__views" role="group" aria-label={words.view}>
              {(
                [
                  [false, faList, words.asList],
                  [true, faTableCellsLarge, words.asGrid],
                ] as const
              ).map(([grid, icon, label]) => (
                <Tooltip key={label} label={label}>
                  <IconButton aria-label={label} aria-pressed={isGrid === grid} variant={isGrid === grid ? "submit" : undefined} color={isGrid === grid ? "primary" : undefined} icon={<FontAwesomeIcon icon={icon} />} onClick={() => setIsGrid(grid)} />
                </Tooltip>
              ))}
            </div>
          )}
          {classes.length > 1 && <AutocompleteField label={words.castBy} data-key="class" value={cls} options={[{ value: ALL, label: words.all }, ...classes.map((value) => ({ value, label: value.charAt(0).toUpperCase() + value.slice(1) }))]} onChange={setCls} />}
          {levels.length > 1 && <SelectField label={words.spellLevel} data-key="level" value={level} options={[{ value: ALL, label: words.all }, ...levels.map((value) => ({ value: String(value), label: words.level(value) }))]} onChange={setLevel} />}
          {table === "enemies" && <SelectField label={words.challenge} data-key="cr" value={band} options={[{ value: ALL, label: words.all }, ...BANDS.map(([value]) => ({ value, label: words.cr(value) }))]} onChange={setBand} />}
        </div>
        {free.length > 1 && (
          <label className="srd__all">
            <input
              type="checkbox"
              checked={isAll}
              ref={(box) => {
                if (box) box.indeterminate = pickedShown > 0 && !isAll;
              }}
              onChange={pickAll}
            />
            {words.pickAll(free.length)}
          </label>
        )}
        <ul className={asGrid ? "srd__list srd__list--grid" : "srd__list"} aria-label={words.title(WORDS.views[table])}>
          {shown.map((entry) => {
            const isIn = isThere(entry.id);
            return (
              <li key={entry.id} className={isIn ? "srd__entry srd__entry--in" : "srd__entry"}>
                {asGrid && <span className="srd__picture">{entry.picture ? <img src={entry.picture} alt="" loading="lazy" /> : nameOf(entry).charAt(0)}</span>}
                <label className="srd__pick">
                  <input type="checkbox" checked={isIn || picked.includes(entry.id)} disabled={isIn} onChange={() => toggle(entry.id)} />
                  <span className="srd__name">{nameOf(entry)}</span>
                </label>
                <Tooltip label={words.info(nameOf(entry))}>
                  <IconButton className="srd__info" aria-label={words.info(nameOf(entry))} icon={<FontAwesomeIcon icon={faCircleInfo} />} onClick={() => setInfo(entry)} />
                </Tooltip>
                <span className="srd__about">{isIn ? words.inGame : aboutOf(entry)}</span>
                {!isIn && !asGrid && entry.cut.length > 0 && <span className="srd__cut">{words.leavesOut(entry.cut)}</span>}
              </li>
            );
          })}
        </ul>
        {shown.length === 0 && <p className="hint">{words.none}</p>}
        {extras.length > 0 && <AlsoAdds extras={extras} leftOut={imported.leftOut} onToggle={toggleExtra} />}
        {lang !== "en" && lang !== undefined && <p className="hint">{words.english(lang)}</p>}
        <div className="srd__actions">
          <Button variant="submit" color="primary" type="submit" disabled={picked.length === 0 || saving}>
            {words.add(picked.length)}
          </Button>
          <Button variant="outlined" type="button" onClick={onClose}>
            {WORDS.close}
          </Button>
        </div>
        <p className="hint srd__credit">{words.credit}</p>
      </div>
    </Dialog>
    {info && <EntryInfo entry={info} onClose={() => setInfo(undefined)} />}
    </>
  );
}
