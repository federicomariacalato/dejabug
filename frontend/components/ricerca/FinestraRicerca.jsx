"use client";

import { RiErrorWarningLine, RiSearchLine } from "@remixicon/react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { GruppoRisultati } from "@/components/ricerca/GruppoRisultati";
import { NessunRisultato } from "@/components/ricerca/NessunRisultato";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { richiesta } from "@/lib/richiesta";

const PAUSA_MS = 300;
const LUNGHEZZA_RICERCA = 2000;

function useRitardato(valore) {
  const [ritardato, setRitardato] = useState(valore);
  useEffect(() => {
    const attesa = setTimeout(() => setRitardato(valore), PAUSA_MS);
    return () => clearTimeout(attesa);
  }, [valore]);
  return ritardato;
}

export function FinestraRicerca({ chiudi }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [testo, setTesto] = useState("");
  const daCercare = testo.trim().slice(-LUNGHEZZA_RICERCA);
  const cercato = useRitardato(daCercare);

  const ricerca = useQuery({
    queryKey: ["bug", "cerca", cercato],
    queryFn: () => richiesta(`/bug/cerca?${new URLSearchParams({ q: cercato })}`),
    enabled: cercato !== "",
    placeholderData: keepPreviousData,
  });
  const ripetizione = useMutation({
    mutationFn: (id) => richiesta(`/bug/${id}/ripetizioni`, { metodo: "POST" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["bug"] }),
  });

  const aggiornata = daCercare === cercato && ricerca.isSuccess && !ricerca.isPlaceholderData;
  const trovati = ricerca.data ?? [];

  function apri(bug) {
    if (ripetizione.isIdle) {
      ripetizione.mutate(bug.id);
    }
    chiudi();
  }

  function premi(evento) {
    if (evento.key !== "Enter" || evento.shiftKey) {
      return;
    }
    evento.preventDefault();
    if (aggiornata && trovati.length > 0) {
      apri(trovati[0]);
      router.push(`/bug/${trovati[0].id}`);
    }
  }

  function risultati() {
    if (daCercare === "") {
      return <p className="px-4 py-6 text-sm text-muted-foreground">Percorsi e numeri di riga possono essere diversi.</p>;
    }
    if (ricerca.isError) {
      return (
        <Alert variant="destructive" className="m-4 w-auto">
          <RiErrorWarningLine />
          <AlertDescription>La ricerca non è riuscita: {ricerca.error.message}</AlertDescription>
        </Alert>
      );
    }
    if (trovati.length === 0) {
      return aggiornata ? (
        <NessunRisultato testo={testo} chiudi={chiudi} />
      ) : (
        <Skeleton className="m-4 h-16" aria-label="Ricerca in corso" />
      );
    }
    return (
      <>
        <GruppoRisultati titolo="I miei bug" bugs={trovati.filter((bug) => bug.mio)} apri={apri} />
        <GruppoRisultati titolo="Bug pubblici di altri" bugs={trovati.filter((bug) => !bug.mio)} apri={apri} />
      </>
    );
  }

  return (
    <>
      <div className="flex items-start gap-3 border-b p-4">
        <RiSearchLine className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <textarea
          aria-label="Errore o parola da cercare"
          placeholder="Incolla un errore o scrivi una parola"
          rows={1}
          value={testo}
          onChange={(e) => setTesto(e.target.value)}
          onKeyDown={premi}
          className="field-sizing-content max-h-40 flex-1 resize-none bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>
      <div className="max-h-[60svh] overflow-y-auto">{risultati()}</div>
      <p className="flex flex-wrap justify-between gap-2 border-t bg-muted/50 px-4 py-2 text-xs text-muted-foreground">
        <span>Aprire un risultato conta come ripetizione.</span>
        <span>Invio apre il primo · Esc chiude</span>
      </p>
    </>
  );
}
