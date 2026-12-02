"use client";

import { RiErrorWarningLine, RiRepeatLine } from "@remixicon/react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { BadgeBug } from "@/components/badge-bug";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { richiesta } from "@/lib/richiesta";

const formatoData = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", year: "numeric" });

function RigaBug({ bug }) {
  return (
    <li className="border-b">
      <Link href={`/bug/${bug.id}`} className="flex items-start gap-6 px-1 py-4 hover:bg-muted/50">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="truncate font-medium">{bug.titolo}</span>
          <span className="truncate text-sm text-muted-foreground">{bug.causa}</span>
          <BadgeBug bug={bug} />
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5 text-sm text-muted-foreground">
          <span className="flex items-center gap-1 font-medium text-foreground" title="Volte che ti è ricapitato">
            <RiRepeatLine className="size-4" aria-hidden="true" />
            {bug.ripetizioni}
          </span>
          <span>{formatoData.format(new Date(bug.creato_il))}</span>
        </div>
      </Link>
    </li>
  );
}

function Contenuto() {
  const bug = useQuery({ queryKey: ["bug"], queryFn: () => richiesta("/bug") });

  if (bug.isPending) {
    return (
      <div className="flex flex-col gap-3" aria-label="Caricamento dei bug">
        {[1, 2, 3].map((n) => (
          <Skeleton key={n} className="h-20 w-full" />
        ))}
      </div>
    );
  }
  if (bug.isError) {
    return (
      <Alert variant="destructive">
        <RiErrorWarningLine />
        <AlertDescription>Non riesco a caricare i tuoi bug: {bug.error.message}</AlertDescription>
      </Alert>
    );
  }
  if (bug.data.length === 0) {
    return (
      <p className="text-muted-foreground">
        Il diario è vuoto. Quando risolvi un errore,{" "}
        <Link href="/bug/nuovo" className="text-primary underline underline-offset-4">
          registralo
        </Link>{" "}
        finché ricordi la causa.
      </p>
    );
  }
  return (
    <ul className="border-t">
      {bug.data.map((b) => (
        <RigaBug key={b.id} bug={b} />
      ))}
    </ul>
  );
}

export default function PaginaMieiBug() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-3xl font-bold">I miei bug</h1>
        <p className="text-muted-foreground">Dal più recente</p>
      </div>
      <Contenuto />
    </div>
  );
}
