"use client";

import { RiDeleteBinLine, RiErrorWarningLine, RiPencilLine } from "@remixicon/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { BadgeBug } from "@/components/badge-bug";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { richiesta } from "@/lib/richiesta";

const formatoData = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", year: "numeric" });

function Sezione({ titolo, children }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">{titolo}</h2>
      {children}
    </section>
  );
}

function CancellaBug({ bug }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [aperta, setAperta] = useState(false);
  const cancella = useMutation({
    mutationFn: () => richiesta(`/bug/${bug.id}`, { metodo: "DELETE" }),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ["bug", String(bug.id)] });
      queryClient.invalidateQueries({ queryKey: ["bug"] });
      router.push("/");
    },
  });

  return (
    <>
      <Button variant="destructive" size="lg" onClick={() => setAperta(true)}>
        <RiDeleteBinLine />
        Cancella
      </Button>
      <AlertDialog open={aperta} onOpenChange={setAperta}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancellare questo bug?</AlertDialogTitle>
            <AlertDialogDescription>
              Spariscono anche le sue ripetizioni. Non si può annullare.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {cancella.isError && <p className="text-sm text-destructive">{cancella.error.message}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel>Tienilo</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => cancella.mutate()} disabled={cancella.isPending}>
              {cancella.isPending ? "Cancellazione…" : "Cancella il bug"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function DettaglioBug({ bug }) {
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

export default function PaginaBug() {
  const { id } = useParams();
  const bug = useQuery({ queryKey: ["bug", id], queryFn: () => richiesta(`/bug/${id}`) });

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Percorso" className="text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          I miei bug
        </Link>
        <span aria-hidden="true"> / </span>
        <span>Dettaglio</span>
      </nav>
      {bug.isPending && <Skeleton className="h-96 w-full" />}
      {bug.isError && (
        <Alert variant="destructive">
          <RiErrorWarningLine />
          <AlertDescription>
            {bug.error.stato === 404 ? "Questo bug non esiste, oppure non è tuo e non è pubblico." : bug.error.message}
          </AlertDescription>
        </Alert>
      )}
      {bug.isSuccess && <DettaglioBug bug={bug.data} />}
    </div>
  );
}
