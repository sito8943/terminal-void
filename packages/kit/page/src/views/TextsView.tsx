import { EmptyState, NoResults } from "@sito/ui";
import { useState } from "react";
import { Count, TextField } from "../components";
import { groupName, groupsOf, langName, placeOf, WORDS } from "../lang";
import { matches, problemsOfText, type Problem, type TextRow, type ViewProps } from "../lib";

interface RowsProps {
  rows: readonly TextRow[];
  langs: readonly string[];
  problems: readonly Problem[];
}

const Rows = ({ rows, langs, problems }: RowsProps) =>
  rows.map((row) => (
    <div key={row.path.join("\n")} className="text-row">
      <h4 className="text-row__label">{placeOf(row.path).label}</h4>
      <div className="langs">
        {langs.map((lang) => (
          <TextField key={lang} row={row} lang={lang} problems={problems} />
        ))}
      </div>
    </div>
  ));

/** The texts of the same room, enemy… go together under its id. */
const Things = ({ rows, ...rest }: RowsProps) =>
  [...Map.groupBy(rows, ({ path }) => placeOf(path).id)].map(([id, own]) =>
    id === undefined ? (
      <Rows key="" rows={own} {...rest} />
    ) : (
      <section key={id} className="thing">
        <h3 className="thing__id">{id}</h3>
        <Rows rows={own} {...rest} />
      </section>
    ),
  );

/** Every text of the game, each language next to the others. */
export function TextsView({ project: { editing, problems }, item: group }: ViewProps) {
  const [search, setSearch] = useState("");
  const { texts, langs } = editing;
  const words = WORDS.texts;
  if (langs.length === 0) return <EmptyState title={words.broken} />;

  const groups = groupsOf(texts);
  const shown = group !== undefined && groups.includes(group) ? group : groups[0];
  const isSearching = search.trim() !== "";
  const inGroup = (name: string) => texts.filter(({ path }) => placeOf(path).group === name);
  const wrongIn = (name: string) => inGroup(name).filter((row) => langs.some((lang) => problemsOfText(problems, lang, row, words.missing).length > 0)).length;
  const found = groups
    .filter((name) => isSearching || name === shown)
    .map((name) => ({ name, rows: isSearching ? inGroup(name).filter((row) => matches(row, search)) : inGroup(name) }))
    .filter(({ rows }) => rows.length > 0);

  return (
    <>
      <input className="control control--search" type="search" value={search} placeholder={words.search} aria-label={words.search} onChange={(event) => setSearch(event.target.value)} />
      <nav className="tabs" aria-label={words.kinds}>
        {groups.map((name) => (
          <a key={name} className="tabs__tab" href={`#texts/${name}`} aria-current={!isSearching && name === shown ? "true" : undefined} onClick={() => setSearch("")}>
            {groupName(name)}
            <Count of={wrongIn(name)} />
          </a>
        ))}
      </nav>
      {found.length === 0 && <NoResults message={words.noResults(search.trim())} clearLabel={words.clear} onClear={() => setSearch("")} />}
      {found.map(({ name, rows }) => (
        <section key={name}>
          <h2>{groupName(name)}</h2>
          <div className="langs langs--heads">
            {langs.map((lang) => (
              <strong key={lang}>{langName(lang)}</strong>
            ))}
          </div>
          <Things rows={rows} langs={langs} problems={problems} />
        </section>
      ))}
    </>
  );
}
