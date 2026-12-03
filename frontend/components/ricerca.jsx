"use client";

import { RiErrorWarningLine, RiRepeatLine, RiSearchLine } from "@remixicon/react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BadgeBug } from "@/components/badge-bug";
import { useBozza } from "@/components/bozza-bug";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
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

function Gruppo({ titolo, bugs, apri }) {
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

function NessunRisultato({ testo, chiudi }) {
  const router = useRouter();
  const nelForm = usePathname() === "/bug/nuovo";
  const { ricomincia } = useBozza();

  function registra() {
    ricomincia(testo);
    router.push("/bug/nuovo");
    chiudi();
  }

  return (
    <div className="flex flex-col items-center gap-4 px-4 py-10 text-center text-sm">
      <p>
        <strong>Nessun bug trovato</strong>, né tra i tuoi né tra quelli pubblici.
      </p>
      {nelForm ? (
        <Button size="lg" onClick={chiudi}>
          Torna al form
        </Button>
      ) : (
        <Button size="lg" onClick={registra}>
          Registra questo errore
        </Button>
      )}
    </div>
  );
}

function FinestraRicerca({ chiudi }) {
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
        <Gruppo titolo="I miei bug" bugs={trovati.filter((bug) => bug.mio)} apri={apri} />
        <Gruppo titolo="Bug pubblici di altri" bugs={trovati.filter((bug) => !bug.mio)} apri={apri} />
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

export function Ricerca() {
  const [aperta, setAperta] = useState(false);

  useEffect(() => {
    function scorciatoia(evento) {
      if ((evento.metaKey || evento.ctrlKey) && evento.key.toLowerCase() === "k") {
        evento.preventDefault();
        setAperta(true);
      }
    }
    window.addEventListener("keydown", scorciatoia);
    return () => window.removeEventListener("keydown", scorciatoia);
  }, []);

  return (
    <>
      <Button
        variant="outline"
        size="lg"
        onClick={() => setAperta(true)}
        className="min-w-0 flex-1 justify-start text-muted-foreground md:max-w-lg"
      >
        <RiSearchLine />
        <span className="flex-1 truncate text-left">Incolla un errore o cerca una parola</span>
        <kbd className="hidden text-xs md:inline">⌘K / Ctrl+K</kbd>
      </Button>
      <Dialog open={aperta} onOpenChange={setAperta}>
        <DialogContent showCloseButton={false} className="top-16 translate-y-0 gap-0 p-0 sm:max-w-2xl">
          <DialogTitle className="sr-only">Cerca un bug</DialogTitle>
          <FinestraRicerca chiudi={() => setAperta(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
