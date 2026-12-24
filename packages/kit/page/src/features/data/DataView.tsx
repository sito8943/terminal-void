import { Table } from "@/features/data/components/Table";
import { WORDS } from "@/lang";
import type { ViewProps } from "@/shared/lib";

/** Everything in data/, only to read. */
export function DataView({ project: { tables, settings, rules } }: ViewProps) {
  const words = WORDS.data;
  return (
    <>
      <p className="hint">{words.hint}</p>
      {tables.map(({ name, columns, rows }) => (
        <section key={name}>
          <h2>{`${name} (${rows.length})`}</h2>
          <Table headers={[words.id, words.name, ...columns]} rows={rows.map((row) => [row.id, row.name, ...row.cells])} />
        </section>
      ))}
      {([[words.settings, settings], [words.rules, rules]] as const).map(
        ([title, pairs]) =>
          pairs.length > 0 && (
            <section key={title}>
              <h2>{title}</h2>
              <Table headers={[words.name, words.value]} rows={pairs} />
            </section>
          ),
      )}
    </>
  );
}
