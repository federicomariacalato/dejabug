"use client";

import { usePathname, useRouter } from "next/navigation";
import { useBozza } from "@/components/bug/BozzaBug";
import { Button } from "@/components/ui/button";

export function NessunRisultato({ testo, chiudi }) {
  const router = useRouter();
  const nelForm = usePathname() === "/bug/nuovo";
  const { ricomincia } = useBozza();

  function registra() {
    ricomincia(testo);
    router.push("/bug/nuovo");
    chiudi();
  }

  return (
    <div className="flex flex-col items-center gap-4 px-4 py-10 text-center text-sm">
      <p>
        <strong>Nessun bug trovato</strong>, né tra i tuoi né tra quelli pubblici.
      </p>
      {nelForm ? (
        <Button size="lg" onClick={chiudi}>
          Torna al form
        </Button>
      ) : (
        <Button size="lg" onClick={registra}>
          Registra questo errore
        </Button>
      )}
    </div>
  );
}
