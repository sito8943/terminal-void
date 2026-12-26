import { Button, Dialog } from "@sito/ui";
import { importOf, PACK, type Entry, type SrdTable } from "@terminal-void/srd";
import { useMemo, useState } from "react";
import { CLOSE_ICON, SearchField, SelectField } from "@/shared/components";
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

/** Things of the D&D SRD to pick, with what each leaves out and what else comes with them; added as one change. */
export function ImportDialog({ project, table, onClose }: ImportDialogProps) {
  const words = WORDS.things.srd;
  const change = useChange();
  const have = useMemo(() => haveOf(project), [project]);
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState(ALL);
  const [band, setBand] = useState(ALL);
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [saving, setSaving] = useState(false);
  const entries = PACK[table];
  const isThere = (id: string) => have.ids[table]?.includes(id) === true;
  const kinds = [...new Set(entries.flatMap(({ tags }) => (tags.type ? [tags.type] : [])))].toSorted();
  const range = BANDS.find(([value]) => value === band);
  const wanted = search.trim().toLowerCase();
  const shown = entries
    .filter((entry) => `${entry.id} ${nameOf(entry)}`.toLowerCase().includes(wanted))
    .filter(({ tags }) => kind === ALL || tags.type === kind)
    .filter(({ tags }) => !range || (tags.cr !== undefined && tags.cr >= range[1] && tags.cr <= range[2]))
    .toSorted((a, b) => (a.tags.cr ?? 0) - (b.tags.cr ?? 0) || nameOf(a).localeCompare(nameOf(b)));
  const imported = importOf(PACK, have, picked.map((id) => ({ table, id })));
  const needed = imported.entries.filter(({ isNeeded }) => isNeeded);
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
    const isDone = await change(importEdits(project, imported), words.done(picked.length, needed.length));
    setSaving(false);
    if (isDone) onClose();
  };

  return (
    <Dialog
      open
      title={words.title(WORDS.views[table])}
      closeLabel={WORDS.close}
      closeIcon={CLOSE_ICON}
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
        <ul className="srd__list" aria-label={words.title(WORDS.views[table])}>
          {shown.map((entry) => {
            const isIn = isThere(entry.id);
            return (
              <li key={entry.id}>
                <label className={isIn ? "srd__entry srd__entry--in" : "srd__entry"}>
                  <input type="checkbox" checked={isIn || picked.includes(entry.id)} disabled={isIn} onChange={() => toggle(entry.id)} />
                  <span className="srd__name">{nameOf(entry)}</span>
                  <span className="srd__about">{isIn ? words.inGame : aboutOf(entry)}</span>
                  {!isIn && entry.cut.length > 0 && <span className="srd__cut">{words.leavesOut(entry.cut)}</span>}
                </label>
              </li>
            );
          })}
        </ul>
        {shown.length === 0 && <p className="hint">{words.none}</p>}
        {needed.length > 0 && <p className="srd__brings">{words.brings(needed.map(({ table: from, entry }) => `${nameOf(entry)} (${WORDS.things.one[from]})`))}</p>}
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
  );
}
