"use client";

import { RiErrorWarningLine } from "@remixicon/react";
import { useQuery } from "@tanstack/react-query";
import { GraficoBarre } from "@/components/statistiche/GraficoBarre";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { richiesta } from "@/lib/richiesta";

export function Statistica({ titolo, descrizione, nome, creaRiga, vuota }) {
  const dati = useQuery({ queryKey: ["statistiche", nome], queryFn: () => richiesta(`/statistiche/${nome}`) });

  return (
    <section className="flex flex-col gap-4 border-t pt-6">
      <div>
        <h2 className="font-heading text-xl font-semibold">{titolo}</h2>
        <p className="text-sm text-muted-foreground">{descrizione}</p>
      </div>
      {dati.isPending && <Skeleton className="h-40 w-full" aria-label="Caricamento del grafico" />}
      {dati.isError && (
        <Alert variant="destructive">
          <RiErrorWarningLine />
          <AlertDescription>Non riesco a caricare il grafico: {dati.error.message}</AlertDescription>
        </Alert>
      )}
      {dati.isSuccess &&
        (dati.data.length === 0 ? <p className="text-sm">{vuota}</p> : <GraficoBarre righe={dati.data.map(creaRiga)} />)}
    </section>
  );
}
