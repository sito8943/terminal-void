import type { ReactNode } from "react";

/** The fields of one thing, under its title. */
export function Card({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <section className="card">
      <h3 className="card__title">{title}</h3>
      {children}
    </section>
  );
}
