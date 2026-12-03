"use client";

import { createContext, startTransition, useContext, useState } from "react";

const ContestoBozza = createContext(null);

export function FornitoreBozza({ children }) {
  const [bozza, setBozza] = useState({ numero: 0, errore: "" });

  function ricomincia(errore = "") {
    startTransition(() => {
      setBozza((precedente) => ({ numero: precedente.numero + 1, errore }));
    });
  }

  return <ContestoBozza value={{ ...bozza, ricomincia }}>{children}</ContestoBozza>;
}

export function useBozza() {
  return useContext(ContestoBozza);
}
