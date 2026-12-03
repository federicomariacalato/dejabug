"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox";
import { richiesta } from "@/lib/richiesta";

const MASSIMO_TECNOLOGIE = 10;

function pulisci(nomi) {
  return [...new Set(nomi.map((nome) => nome.trim().toLowerCase()).filter(Boolean))];
}

export function CampoTecnologie({ id, valore, cambia, nonValido }) {
  const ancora = useComboboxAnchor();
  const [testo, setTesto] = useState("");
  const usate = useQuery({ queryKey: ["tecnologie"], queryFn: () => richiesta("/tecnologie") });

  const nuova = testo.trim().toLowerCase();
  const conosciute = pulisci([...(usate.data ?? []), ...valore]);
  const proposte = nuova && !conosciute.includes(nuova) ? [...conosciute, nuova] : conosciute;

  return (
    <Combobox
      multiple
      autoHighlight
      items={proposte}
      value={valore}
      onValueChange={(nomi) => cambia(pulisci(nomi).slice(0, MASSIMO_TECNOLOGIE))}
      inputValue={testo}
      onInputValueChange={setTesto}
    >
      <ComboboxChips ref={ancora}>
        <ComboboxValue>
          {(scelte) => (
            <>
              {scelte.map((nome) => (
                <ComboboxChip key={nome}>{nome}</ComboboxChip>
              ))}
              <ComboboxChipsInput
                id={id}
                aria-invalid={nonValido}
                maxLength={30}
                placeholder={scelte.length === 0 ? "python, git, react…" : ""}
              />
            </>
          )}
        </ComboboxValue>
      </ComboboxChips>
      <ComboboxContent anchor={ancora}>
        <ComboboxEmpty>Scrivi il nome di una tecnologia</ComboboxEmpty>
        <ComboboxList>
          {(nome) => (
            <ComboboxItem key={nome} value={nome}>
              {nome === nuova && !conosciute.includes(nome) ? `Aggiungi «${nome}»` : nome}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
