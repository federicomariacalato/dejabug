"use client";

import { RiErrorWarningLine } from "@remixicon/react";
import { useQuery } from "@tanstack/react-query";
import { GraficoBarre } from "@/components/grafico-barre";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { richiesta } from "@/lib/richiesta";

function rigaRipetuto(bug) {
  return { id: bug.id, nome: bug.titolo, ripetizioni: bug.ripetizioni, indirizzo: `/bug/${bug.id}` };
}

function rigaTipo({ tipo_errore, ripetizioni }) {
  const nome = tipo_errore ?? "Senza tipo";
  return { id: nome, nome, ripetizioni };
}

function Statistica({ titolo, descrizione, nome, creaRiga, vuota }) {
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

export default function PaginaStatistiche() {
  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="font-heading text-3xl font-bold">Statistiche</h1>
        <p className="text-muted-foreground">Quali errori ripeti più spesso</p>
      </div>
      <Statistica
        titolo="Errori ripetuti"
        descrizione="I tuoi bug che hai riaperto dalla ricerca. La prima volta è quando li hai registrati."
        nome="ripetuti"
        creaRiga={rigaRipetuto}
        vuota="Nessun errore ripetuto, per ora."
      />
      <Statistica
        titolo="Tipi di errore cercati"
        descrizione="I bug che hai registrato o aperto dalla ricerca, compresi quelli pubblici degli altri."
        nome="tipi"
        creaRiga={rigaTipo}
        vuota="Registra un bug o aprine uno dalla ricerca: comparirà qui."
      />
    </div>
  );
}
