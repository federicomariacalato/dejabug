"use client";

import { RiErrorWarningLine } from "@remixicon/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { useRouter } from "next/navigation";
import mascotte from "@/public/mascotte.png";
import { useId } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

function ModuloAccesso({ registrazione }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const accesso = useMutation({
    mutationFn: (dati) =>
      richiesta(registrazione ? "/registrazione" : "/login", { metodo: "POST", corpo: dati }),
    onSuccess: () => {
      queryClient.clear();
      router.replace("/");
    },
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

export default function PaginaAccesso() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted px-4 py-12">
      <div className="flex flex-col items-center gap-2 text-center">
        <Image src={mascotte} alt="" width={128} height={128} preload className="[image-rendering:pixelated]" />
        <h1 className="font-heading text-3xl font-bold">DejaBug</h1>
        <p className="max-w-xs text-sm text-muted-foreground">
          Il diario dei tuoi bug. Ritrovi causa e soluzione quando ti ricapitano.
        </p>
      </div>
      <Card className="w-full max-w-sm">
        <CardContent>
          <Tabs defaultValue="accedi">
            <TabsList className="w-full">
              <TabsTrigger value="accedi">Accedi</TabsTrigger>
              <TabsTrigger value="registrati">Registrati</TabsTrigger>
            </TabsList>
            <TabsContent value="accedi" className="pt-4">
              <ModuloAccesso />
            </TabsContent>
            <TabsContent value="registrati" className="pt-4">
              <ModuloAccesso registrazione />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </main>
  );
}
