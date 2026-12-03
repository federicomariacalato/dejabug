"use client";

import { RiSearchLine } from "@remixicon/react";
import { useEffect, useState } from "react";
import { FinestraRicerca } from "@/components/ricerca/FinestraRicerca";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

export function Ricerca() {
  const [aperta, setAperta] = useState(false);

  useEffect(() => {
    function scorciatoia(evento) {
      if ((evento.metaKey || evento.ctrlKey) && evento.key.toLowerCase() === "k") {
        evento.preventDefault();
        setAperta(true);
      }
    }
    window.addEventListener("keydown", scorciatoia);
    return () => window.removeEventListener("keydown", scorciatoia);
  }, []);

  return (
    <>
      <Button
        variant="outline"
        size="lg"
        onClick={() => setAperta(true)}
        className="min-w-0 flex-1 justify-start text-muted-foreground md:max-w-lg"
      >
        <RiSearchLine />
        <span className="flex-1 truncate text-left">Incolla un errore o cerca una parola</span>
        <kbd className="hidden text-xs md:inline">⌘K / Ctrl+K</kbd>
      </Button>
      <Dialog open={aperta} onOpenChange={setAperta}>
        <DialogContent showCloseButton={false} className="top-16 translate-y-0 gap-0 p-0 sm:max-w-2xl">
          <DialogTitle className="sr-only">Cerca un bug</DialogTitle>
          <FinestraRicerca chiudi={() => setAperta(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
