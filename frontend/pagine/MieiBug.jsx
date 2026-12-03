"use client";

import { RiErrorWarningLine } from "@remixicon/react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { RigaBug } from "@/components/bug/RigaBug";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { richiesta } from "@/lib/richiesta";

function Contenuto() {
  const bug = useQuery({ queryKey: ["bug"], queryFn: () => richiesta("/bug") });

  if (bug.isPending) {
    return (
      <div className="flex flex-col gap-3" aria-label="Caricamento dei bug">
        {[1, 2, 3].map((n) => (
          <Skeleton key={n} className="h-20 w-full" />
        ))}
      </div>
    );
  }
  if (bug.isError) {
    return (
      <Alert variant="destructive">
        <RiErrorWarningLine />
        <AlertDescription>Non riesco a caricare i tuoi bug: {bug.error.message}</AlertDescription>
      </Alert>
    );
  }
  if (bug.data.length === 0) {
    return (
      <p className="text-muted-foreground">
        Il diario è vuoto. Quando risolvi un errore,{" "}
        <Link href="/bug/nuovo" className="text-primary underline underline-offset-4">
          registralo
        </Link>{" "}
        finché ricordi la causa.
      </p>
    );
  }
  return (
    <ul className="border-t">
      {bug.data.map((b) => (
        <RigaBug key={b.id} bug={b} />
      ))}
    </ul>
  );
}

export default function MieiBug() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-3xl font-bold">I miei bug</h1>
        <p className="text-muted-foreground">Dal più recente</p>
      </div>
      <Contenuto />
    </div>
  );
}
