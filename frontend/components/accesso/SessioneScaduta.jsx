"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { richiesta } from "@/lib/richiesta";

export function SessioneScaduta({ email, rientrato }) {
  const [password, setPassword] = useState("");
  const rientra = useMutation({
    mutationFn: () => richiesta("/login", { metodo: "POST", corpo: { email, password } }),
    onSuccess: rientrato,
  });

  function invia(evento) {
    evento.preventDefault();
    rientra.mutate();
  }

  return (
    <AlertDialog open>
      <AlertDialogContent>
        <form onSubmit={invia} className="grid gap-4">
          <AlertDialogHeader>
            <AlertDialogTitle>La sessione è scaduta</AlertDialogTitle>
            <AlertDialogDescription>
              Rientra come {email}. Quello che hai scritto resta qui.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Field data-invalid={rientra.isError}>
            <FieldLabel htmlFor="password-per-rientrare">Password</FieldLabel>
            <Input
              id="password-per-rientrare"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={rientra.isError}
            />
            <FieldError>{rientra.error?.message}</FieldError>
          </Field>
          <AlertDialogFooter>
            <Button type="button" variant="ghost" onClick={() => window.location.replace("/accesso")}>
              Usa un altro account
            </Button>
            <Button type="submit" disabled={rientra.isPending}>
              {rientra.isPending ? "Un attimo…" : "Rientra"}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
