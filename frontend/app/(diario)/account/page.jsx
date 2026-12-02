"use client";

import { RiDeleteBinLine } from "@remixicon/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { richiesta } from "@/lib/richiesta";

const formatoData = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", year: "numeric" });

function DatiUtente() {
  const io = useQuery({ queryKey: ["io"], queryFn: () => richiesta("/utenti/io") });
  if (io.isPending) {
    return <Skeleton className="h-20 w-full" />;
  }
  if (io.isError) {
    return <p className="text-destructive">{io.error.message}</p>;
  }
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
      <dt className="text-muted-foreground">Nome</dt>
      <dd>{io.data.nome}</dd>
      <dt className="text-muted-foreground">Email</dt>
      <dd>{io.data.email}</dd>
      <dt className="text-muted-foreground">Iscritto il</dt>
      <dd>{formatoData.format(new Date(io.data.creato_il))}</dd>
    </dl>
  );
}

function CancellaAccount() {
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

export default function PaginaAccount() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-heading text-3xl font-bold">Il tuo account</h1>
      <DatiUtente />
      <CancellaAccount />
    </div>
  );
}
