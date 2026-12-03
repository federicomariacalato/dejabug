"use client";

import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { richiesta } from "@/lib/richiesta";

const formatoData = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", year: "numeric" });

export function DatiUtente() {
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
