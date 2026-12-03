"use client";

import { RiDeleteBinLine } from "@remixicon/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { richiesta } from "@/lib/richiesta";

export function CancellaAccount() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [password, setPassword] = useState("");
  const cancella = useMutation({
    mutationFn: () => richiesta("/utenti/io", { metodo: "DELETE", corpo: { password } }),
    onSuccess: () => {
      queryClient.clear();
      router.replace("/accesso");
    },
  });

  function invia(evento) {
    evento.preventDefault();
    cancella.mutate();
  }

  return (
    <form onSubmit={invia} className="flex flex-col gap-4 border border-destructive/40 p-6">
      <div>
        <h2 className="font-heading text-xl font-bold">Cancella l&apos;account</h2>
        <p className="text-sm text-muted-foreground">
          Spariscono tutti i tuoi bug e le ripetizioni che hai aperto. Non si può annullare.
        </p>
      </div>
      <FieldGroup>
        <Field data-invalid={cancella.isError}>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={cancella.isError}
          />
          <FieldDescription>Reinseriscila per confermare che sei tu.</FieldDescription>
          <FieldError>{cancella.error?.message}</FieldError>
        </Field>
      </FieldGroup>
      <Button type="submit" variant="destructive" size="lg" className="w-fit" disabled={!password || cancella.isPending}>
        <RiDeleteBinLine />
        {cancella.isPending ? "Cancellazione…" : "Cancella il mio account"}
      </Button>
    </form>
  );
}
