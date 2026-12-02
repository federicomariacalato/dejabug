function messaggioDiCampo(errore) {
  if (["missing", "string_too_short", "too_short"].includes(errore.type)) {
    return "Campo obbligatorio";
  }
  if (["string_too_long", "too_long"].includes(errore.type)) {
    return "Testo troppo lungo";
  }
  if (errore.msg.includes("not a valid email address")) {
    return "Email non valida";
  }
  return errore.msg.replace(/^Value error, /, "");
}

export function erroriPerCampo(dettaglio) {
  if (!Array.isArray(dettaglio)) {
    return {};
  }
  const errori = {};
  for (const errore of dettaglio) {
    const campo = errore.loc.findLast((parte) => typeof parte === "string");
    errori[campo] ??= messaggioDiCampo(errore);
  }
  return errori;
}

export class ErroreApi extends Error {
  constructor(stato, dettaglio) {
    super(typeof dettaglio === "string" ? dettaglio : stato === 422 ? "Controlla i campi segnati" : `Errore ${stato}`);
    this.stato = stato;
    this.campi = erroriPerCampo(dettaglio);
  }
}

export async function richiesta(percorso, { metodo = "GET", corpo } = {}) {
  const risposta = await fetch(`/api${percorso}`, {
    method: metodo,
    headers: corpo === undefined ? undefined : { "Content-Type": "application/json" },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  if (risposta.status === 204) {
    return null;
  }
  const dati = await risposta.json().catch(() => null);
  if (!risposta.ok) {
    throw new ErroreApi(risposta.status, dati?.detail);
  }
  return dati;
}
