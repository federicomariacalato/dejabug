"use client";

import { RiAlertLine, RiErrorWarningLine } from "@remixicon/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CampoTecnologie } from "@/components/bug/CampoTecnologie";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { controllaBug, LUNGHEZZA_TITOLO, titoloSuggerito } from "@/lib/bug";
import { richiesta } from "@/lib/richiesta";

function Etichetta({ per, obbligatorio, children }) {
  return (
    <FieldLabel htmlFor={per}>
      {children}
      {obbligatorio && (
        <span className="text-destructive" aria-hidden="true">
          *
        </span>
      )}
    </FieldLabel>
  );
}

export function FormBug({ bug, erroreIniziale = "", dopoSalvataggio }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [errore, setErrore] = useState(bug?.errore ?? erroreIniziale);
  const [titolo, setTitolo] = useState(bug?.titolo ?? "");
  const [causa, setCausa] = useState(bug?.causa ?? "");
  const [soluzione, setSoluzione] = useState(bug?.soluzione ?? "");
  const [tecnologie, setTecnologie] = useState(bug?.tecnologie ?? []);
  const [pubblico, setPubblico] = useState(bug?.pubblico ?? false);
  const [avvisoAperto, setAvvisoAperto] = useState(false);
  const [erroriNelBrowser, setErroriNelBrowser] = useState({});
  const [cambiaPagina, iniziaCambioPagina] = useTransition();

  const salva = useMutation({
    mutationFn: (dati) =>
      richiesta(bug ? `/bug/${bug.id}` : "/bug", { metodo: bug ? "PUT" : "POST", corpo: dati }),
    onSuccess: (salvato) => {
      queryClient.setQueryData(["bug", String(salvato.id)], salvato);
      queryClient.invalidateQueries({ queryKey: ["bug"] });
      queryClient.invalidateQueries({ queryKey: ["tecnologie"] });
      iniziaCambioPagina(() => router.push(`/bug/${salvato.id}`));
      dopoSalvataggio?.();
    },
  });
  const campi = salva.error?.campi ?? {};
  const errori = { ...campi, ...erroriNelBrowser };
  const erroreGenerale = salva.error && Object.keys(campi).length === 0;
  const occupato = salva.isPending || cambiaPagina;

  function invia(evento) {
    evento.preventDefault();
    const dati = { titolo: titolo.trim(), errore, causa, soluzione, tecnologie, pubblico };
    const mancanti = controllaBug(dati);
    setErroriNelBrowser(mancanti);
    if (Object.keys(mancanti).length === 0) {
      salva.mutate(dati);
    }
  }

  function cambiaPubblico(acceso) {
    if (acceso) {
      setAvvisoAperto(true);
    } else {
      setPubblico(false);
    }
  }

  return (
    <form onSubmit={invia} noValidate>
      <FieldGroup>
        <Field data-invalid={Boolean(errori.errore)}>
          <Etichetta per="errore" obbligatorio>
            Messaggio d&apos;errore
          </Etichetta>
          <Textarea
            id="errore"
            rows={6}
            value={errore}
            onChange={(e) => setErrore(e.target.value)}
            aria-invalid={Boolean(errori.errore)}
            aria-required="true"
            placeholder="Incolla qui l'errore, anche tutto il traceback"
          />
          <FieldError>{errori.errore}</FieldError>
        </Field>

        <Field data-invalid={Boolean(errori.titolo)}>
          <Etichetta per="titolo">Titolo</Etichetta>
          <Input
            id="titolo"
            value={titolo}
            onChange={(e) => setTitolo(e.target.value)}
            maxLength={LUNGHEZZA_TITOLO}
            placeholder={titoloSuggerito(errore) || "L'ultima riga dell'errore"}
            aria-invalid={Boolean(errori.titolo)}
          />
          <FieldDescription>Se lo lasci vuoto usiamo l&apos;ultima riga dell&apos;errore.</FieldDescription>
          <FieldError>{errori.titolo}</FieldError>
        </Field>

        <Field data-invalid={Boolean(errori.causa)}>
          <Etichetta per="causa" obbligatorio>
            Causa
          </Etichetta>
          <Textarea
            id="causa"
            rows={3}
            value={causa}
            onChange={(e) => setCausa(e.target.value)}
            aria-invalid={Boolean(errori.causa)}
            aria-required="true"
            placeholder="Perché è successo?"
          />
          <FieldError>{errori.causa}</FieldError>
        </Field>

        <Field data-invalid={Boolean(errori.soluzione)}>
          <Etichetta per="soluzione" obbligatorio>
            Soluzione
          </Etichetta>
          <Textarea
            id="soluzione"
            rows={3}
            value={soluzione}
            onChange={(e) => setSoluzione(e.target.value)}
            aria-invalid={Boolean(errori.soluzione)}
            aria-required="true"
            placeholder="Cosa hai fatto per risolverlo?"
          />
          <FieldError>{errori.soluzione}</FieldError>
        </Field>

        <Field data-invalid={Boolean(errori.tecnologie)}>
          <Etichetta per="tecnologie" obbligatorio>
            Tecnologie
          </Etichetta>
          <CampoTecnologie
            id="tecnologie"
            valore={tecnologie}
            cambia={setTecnologie}
            nonValido={Boolean(errori.tecnologie)}
          />
          <FieldDescription>Ti suggeriamo quelle che hai già usato. Le salviamo in minuscolo.</FieldDescription>
          <FieldError>{errori.tecnologie}</FieldError>
        </Field>

        <Field orientation="horizontal" className="border p-4">
          <Switch id="pubblico" checked={pubblico} onCheckedChange={cambiaPubblico} />
          <FieldContent>
            <FieldLabel htmlFor="pubblico" id="pubblico-label">
              Rendi pubblico
            </FieldLabel>
            <FieldDescription>
              Gli altri utenti lo troveranno nella ricerca e lo potranno solo leggere. Di default è privato.
            </FieldDescription>
          </FieldContent>
        </Field>

        {erroreGenerale && (
          <Alert variant="destructive">
            <RiErrorWarningLine />
            <AlertDescription>Il bug non è stato salvato: {salva.error.message}</AlertDescription>
          </Alert>
        )}

        <div className="flex flex-wrap items-center gap-3 border-t pt-6">
          <p className="w-full text-xs text-muted-foreground">
            I campi con <span className="text-destructive">*</span> sono obbligatori.
          </p>
          <Button type="submit" size="lg" disabled={occupato}>
            {occupato ? "Salvataggio…" : "Salva il bug"}
          </Button>
          <Link href={bug ? `/bug/${bug.id}` : "/"} className={buttonVariants({ variant: "ghost", size: "lg" })}>
            Annulla
          </Link>
        </div>
      </FieldGroup>

      <AlertDialog open={avvisoAperto} onOpenChange={setAvvisoAperto}>
        <AlertDialogContent className="data-[size=default]:sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogMedia>
              <RiAlertLine />
            </AlertDialogMedia>
            <AlertDialogTitle>Prima di renderlo pubblico</AlertDialogTitle>
            <AlertDialogDescription>
              Gli altri utenti leggeranno errore, causa e soluzione. Controlla di non aver incollato dati
              sensibili: chiavi API, token e password, indirizzi di database con utente e password, percorsi con il
              tuo nome (come /Users/mario/…).
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Lascia privato</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setPubblico(true);
                setAvvisoAperto(false);
              }}
            >
              Ho controllato, rendi pubblico
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}
