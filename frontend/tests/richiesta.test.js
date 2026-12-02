import { afterEach, describe, expect, it, vi } from "vitest";
import { ErroreApi, erroriPerCampo, richiesta } from "@/lib/richiesta";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("erroriPerCampo", () => {
  it("un campo mancante diventa Campo obbligatorio", () => {
    const dettaglio = [{ type: "missing", loc: ["body", "causa"], msg: "Field required" }];
    expect(erroriPerCampo(dettaglio)).toEqual({ causa: "Campo obbligatorio" });
  });

  it("l'errore su una tecnologia della lista finisce sotto tecnologie", () => {
    const dettaglio = [{ type: "string_too_long", loc: ["body", "tecnologie", 0], msg: "String should have at most 30 characters" }];
    expect(erroriPerCampo(dettaglio)).toEqual({ tecnologie: "Testo troppo lungo" });
  });

  it("l'email non valida diventa Email non valida", () => {
    const dettaglio = [{ type: "value_error", loc: ["body", "email"], msg: "value is not a valid email address: bad" }];
    expect(erroriPerCampo(dettaglio)).toEqual({ email: "Email non valida" });
  });

  it("i messaggi dei nostri validatori restano senza il prefisso Value error", () => {
    const dettaglio = [{ type: "value_error", loc: ["body", "errore"], msg: "Value error, deve contenere almeno una riga di testo" }];
    expect(erroriPerCampo(dettaglio)).toEqual({ errore: "deve contenere almeno una riga di testo" });
  });

  it("di due errori sullo stesso campo tiene il primo", () => {
    const dettaglio = [
      { type: "missing", loc: ["body", "causa"], msg: "Field required" },
      { type: "string_too_long", loc: ["body", "causa"], msg: "troppo lungo" },
    ];
    expect(erroriPerCampo(dettaglio)).toEqual({ causa: "Campo obbligatorio" });
  });

  it("un errore che non è una lista non produce campi", () => {
    expect(erroriPerCampo("Email già registrata")).toEqual({});
  });
});

describe("richiesta", () => {
  it("chiama /api con il corpo in JSON e restituisce i dati", async () => {
    const fetchFinto = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: 1 }), { status: 201 }));
    vi.stubGlobal("fetch", fetchFinto);

    const dati = await richiesta("/bug", { metodo: "POST", corpo: { titolo: "x" } });

    expect(dati).toEqual({ id: 1 });
    expect(fetchFinto).toHaveBeenCalledWith("/api/bug", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titolo: "x" }),
    });
  });

  it("con 204 restituisce null", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    expect(await richiesta("/bug/1", { metodo: "DELETE" })).toBeNull();
  });

  it("con un errore lancia ErroreApi con lo stato e il messaggio di FastAPI", async () => {
    const corpo = JSON.stringify({ detail: "Password sbagliata" });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(corpo, { status: 403 })));

    const errore = await richiesta("/utenti/io", { metodo: "DELETE" }).catch((e) => e);

    expect(errore).toBeInstanceOf(ErroreApi);
    expect(errore.stato).toBe(403);
    expect(errore.message).toBe("Password sbagliata");
    expect(errore.campi).toEqual({});
  });

  it("con un 422 l'errore porta i campi da segnare", async () => {
    const corpo = JSON.stringify({ detail: [{ type: "missing", loc: ["body", "soluzione"], msg: "Field required" }] });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(corpo, { status: 422 })));

    const errore = await richiesta("/bug", { metodo: "POST", corpo: {} }).catch((e) => e);

    expect(errore.message).toBe("Controlla i campi segnati");
    expect(errore.campi).toEqual({ soluzione: "Campo obbligatorio" });
  });
});
