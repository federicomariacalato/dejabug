import { RiPencilLine } from "@remixicon/react";
import Link from "next/link";
import { BadgeBug } from "@/components/bug/BadgeBug";
import { CancellaBug } from "@/components/bug/CancellaBug";
import { buttonVariants } from "@/components/ui/button";

const formatoData = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", year: "numeric" });

function Sezione({ titolo, children }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">{titolo}</h2>
      {children}
    </section>
  );
}

export function SchedaBug({ bug }) {
  const modificato = bug.modificato_il !== bug.creato_il;
  return (
    <article className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl font-medium break-words">{bug.titolo}</h1>
        <BadgeBug bug={bug} />
        <p className="flex flex-wrap gap-x-4 text-sm text-muted-foreground">
          {!bug.mio && <span>Di {bug.autore}</span>}
          <span>Registrato il {formatoData.format(new Date(bug.creato_il))}</span>
          {modificato && <span>Modificato il {formatoData.format(new Date(bug.modificato_il))}</span>}
          <span>
            {bug.mio ? "Ricapitato" : "Aperto da te"} {bug.ripetizioni} {bug.ripetizioni === 1 ? "volta" : "volte"}
          </span>
        </p>
        {bug.mio && (
          <div className="flex flex-wrap gap-3">
            <Link href={`/bug/${bug.id}/modifica`} className={buttonVariants({ variant: "outline", size: "lg" })}>
              <RiPencilLine />
              Modifica
            </Link>
            <CancellaBug bug={bug} />
          </div>
        )}
      </header>

      <Sezione titolo="Errore">
        <pre className="overflow-x-auto border bg-muted p-4 text-sm leading-relaxed">{bug.errore}</pre>
      </Sezione>
      <Sezione titolo="Causa">
        <p className="whitespace-pre-wrap">{bug.causa}</p>
      </Sezione>
      <Sezione titolo="Soluzione">
        <p className="whitespace-pre-wrap">{bug.soluzione}</p>
      </Sezione>
    </article>
  );
}
