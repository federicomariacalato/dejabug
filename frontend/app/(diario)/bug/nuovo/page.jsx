"use client";

import { useBozza } from "@/components/bozza-bug";
import { FormBug } from "@/components/form-bug";

export default function PaginaNuovoBug() {
  const { numero, errore, ricomincia } = useBozza();

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-heading text-3xl font-bold">Nuovo bug</h1>
        <p className="text-muted-foreground">Scrivilo appena l&apos;hai risolto, finché ricordi la causa.</p>
      </div>
      <FormBug key={numero} erroreIniziale={errore} dopoSalvataggio={() => ricomincia()} />
    </div>
  );
}
