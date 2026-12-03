import { RiRepeatLine } from "@remixicon/react";
import Link from "next/link";
import { BadgeBug } from "@/components/bug/BadgeBug";

export function GruppoRisultati({ titolo, bugs, apri }) {
  if (bugs.length === 0) {
    return null;
  }
  return (
    <section className="flex flex-col">
      <h3 className="px-4 pt-4 pb-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">{titolo}</h3>
      <ul>
        {bugs.map((bug) => (
          <li key={bug.id}>
            <Link
              href={`/bug/${bug.id}`}
              onClick={() => apri(bug)}
              className="flex items-start gap-4 px-4 py-3 outline-none hover:bg-muted focus-visible:bg-muted"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="truncate text-sm font-medium">{bug.titolo}</span>
                <span className="truncate text-sm text-muted-foreground">{bug.soluzione}</span>
                <BadgeBug bug={bug} />
              </span>
              <span className="flex items-center gap-1 text-sm font-medium" title="Volte che ti è ricapitato">
                <RiRepeatLine className="size-4" aria-hidden="true" />
                {bug.ripetizioni}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
