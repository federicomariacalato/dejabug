export const LUNGHEZZA_TITOLO = 80;

export function titoloSuggerito(errore) {
  const righe = errore
    .split(/\r?\n/)
    .map((riga) => riga.trim())
    .filter(Boolean);
  return (righe.at(-1) ?? "").slice(0, LUNGHEZZA_TITOLO);
}

export function controllaBug(dati) {
  const errori = {};
  if (!dati.errore.trim()) {
    errori.errore = "Incolla il messaggio d'errore";
  }
  if (!dati.causa.trim()) {
    errori.causa = "Scrivi la causa: è la parte che ti servirà di più la prossima volta";
  }
  if (!dati.soluzione.trim()) {
    errori.soluzione = "Scrivi come l'hai risolto";
  }
  if (dati.tecnologie.length === 0) {
    errori.tecnologie = "Aggiungi almeno una tecnologia";
  }
  return errori;
}
