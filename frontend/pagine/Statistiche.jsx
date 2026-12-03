"use client";

import { Statistica } from "@/components/statistiche/Statistica";

function rigaRipetuto(bug) {
  return { id: bug.id, nome: bug.titolo, ripetizioni: bug.ripetizioni, indirizzo: `/bug/${bug.id}` };
}

function rigaTipo({ tipo_errore, ripetizioni }) {
  const nome = tipo_errore ?? "Senza tipo";
  return { id: nome, nome, ripetizioni };
}

export default function Statistiche() {
  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="font-heading text-3xl font-bold">Statistiche</h1>
        <p className="text-muted-foreground">Quali errori ripeti più spesso</p>
      </div>
      <Statistica
        titolo="Errori ripetuti"
        descrizione="I tuoi bug che hai riaperto dalla ricerca. La prima volta è quando li hai registrati."
        nome="ripetuti"
        creaRiga={rigaRipetuto}
        vuota="Nessun errore ripetuto, per ora."
      />
      <Statistica
        titolo="Tipi di errore cercati"
        descrizione="I bug che hai registrato o aperto dalla ricerca, compresi quelli pubblici degli altri."
        nome="tipi"
        creaRiga={rigaTipo}
        vuota="Registra un bug o aprine uno dalla ricerca: comparirà qui."
      />
    </div>
  );
}
