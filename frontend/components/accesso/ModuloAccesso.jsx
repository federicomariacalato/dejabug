"use client";

import { RiErrorWarningLine } from "@remixicon/react";
import { useMutation } from "@tanstack/react-query";
import { useId } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { richiesta } from "@/lib/richiesta";

function Campo({ nome, etichetta, errore, ...attributi }) {
  const id = useId();
  return (
    <Field data-invalid={Boolean(errore)}>
      <FieldLabel htmlFor={id}>{etichetta}</FieldLabel>
      <Input id={id} name={nome} required aria-invalid={Boolean(errore)} {...attributi} />
      <FieldError>{errore}</FieldError>
    </Field>
  );
}

export function ModuloAccesso({ registrazione }) {
  const accesso = useMutation({
    mutationFn: (dati) =>
      richiesta(registrazione ? "/registrazione" : "/login", { metodo: "POST", corpo: dati }),
    onSuccess: () => window.location.replace("/"),
  });
  const campi = accesso.error?.campi ?? {};

  function invia(evento) {
    evento.preventDefault();
    accesso.mutate(Object.fromEntries(new FormData(evento.currentTarget)));
  }

  return (
    <form onSubmit={invia}>
      <FieldGroup>
        {accesso.error && Object.keys(campi).length === 0 && (
          <Alert variant="destructive">
            <RiErrorWarningLine />
            <AlertDescription>{accesso.error.message}</AlertDescription>
          </Alert>
        )}
        {registrazione && (
          <Campo nome="nome" etichetta="Nome" errore={campi.nome} autoComplete="name" maxLength={50} />
        )}
        <Campo nome="email" etichetta="Email" errore={campi.email} type="email" autoComplete="email" />
        <Campo
          nome="password"
          etichetta="Password"
          errore={campi.password}
          type="password"
          autoComplete={registrazione ? "new-password" : "current-password"}
          minLength={registrazione ? 8 : undefined}
        />
        <Button type="submit" size="lg" disabled={accesso.isPending}>
          {accesso.isPending ? "Un attimo…" : registrazione ? "Crea l'account" : "Accedi"}
        </Button>
      </FieldGroup>
    </form>
  );
}
