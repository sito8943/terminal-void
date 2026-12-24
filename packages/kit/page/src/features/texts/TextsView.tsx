import { EmptyState, NoResults } from "@sito/ui";
import { useState } from "react";
import { Card, Count, GameText, Link, SearchField } from "@/shared/components";
import { groupName, groupsOf, placeOf, WORDS } from "@/lang";
import { addressOf, matches, problemsOfText, type TextRow, type ViewProps } from "@/shared/lib";

interface RowsProps {
  rows: readonly TextRow[];
}

const Rows = ({ rows }: RowsProps) =>
  rows.map((row) => (
    <div key={row.path.join("\n")} className="text-row">
      <h4 className="text-row__label">{placeOf(row.path).label}</h4>
      <GameText row={row} />
    </div>
  ));

/** The texts of the same room, enemy… go together under its id. */
const Things = ({ rows }: RowsProps) =>
  [...Map.groupBy(rows, ({ path }) => placeOf(path).id)].map(([id, own]) =>
    id === undefined ? (
      <Rows key="" rows={own} />
    ) : (
      <Card key={id} title={<code>{id}</code>}>
        <Rows rows={own} />
      </Card>
    ),
  );

/** Every text of the game, in the language picked in the sidebar. */
export function TextsView({ project: { editing, problems }, item: group }: ViewProps) {
  const [search, setSearch] = useState("");
  const { texts, lang } = editing;
  const words = WORDS.texts;
  if (lang === null) return <EmptyState title={words.broken} />;

  const groups = groupsOf(texts);
  const shown = group !== undefined && groups.includes(group) ? group : groups[0];
  const isSearching = search.trim() !== "";
  const inGroup = (name: string) => texts.filter(({ path }) => placeOf(path).group === name);
  const wrongIn = (name: string) => inGroup(name).filter((row) => problemsOfText(problems, lang, row, words.missing).length > 0).length;
  const found = groups
    .filter((name) => isSearching || name === shown)
    .map((name) => ({ name, rows: isSearching ? inGroup(name).filter((row) => matches(row, search)) : inGroup(name) }))
    .filter(({ rows }) => rows.length > 0);

  return (
    <>
      <SearchField label={words.search} value={search} onChange={setSearch} />
      <nav className="tabs" aria-label={words.kinds}>
        {groups.map((name) => (
          <Link key={name} className="tabs__tab" href={addressOf("texts", name)} aria-current={!isSearching && name === shown ? "true" : undefined} onClick={() => setSearch("")}>
            {groupName(name)}
            <Count of={wrongIn(name)} />
          </Link>
        ))}
      </nav>
      {found.length === 0 && <NoResults message={words.noResults(search.trim())} clearLabel={words.clear} onClear={() => setSearch("")} />}
      {found.map(({ name, rows }) => (
        <section key={name}>
          <h2>{groupName(name)}</h2>
          <Things rows={rows} />
        </section>
      ))}
    </>
  );
}
