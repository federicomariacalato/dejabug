import { describe, expect, it } from "vitest";
import { controllaBug, titoloSuggerito } from "@/lib/bug";

const BUG_COMPLETO = {
  titolo: "",
  errore: "TypeError: x is undefined",
  causa: "Una causa",
  soluzione: "Una soluzione",
  tecnologie: ["javascript"],
  pubblico: false,
};

describe("titoloSuggerito", () => {
  it("è l'ultima riga non vuota dell'errore, senza spazi", () => {
    const errore = 'Traceback (most recent call last):\n  File "main.py", line 3\nModuleNotFoundError: No module named \'numpy\'\n\n   ';
    expect(titoloSuggerito(errore)).toBe("ModuleNotFoundError: No module named 'numpy'");
  });

  it("funziona anche con gli a capo di Windows", () => {
    expect(titoloSuggerito("prima riga\r\nfatal: not a git repository\r\n")).toBe("fatal: not a git repository");
  });

  it("è tagliato a 80 caratteri", () => {
    expect(titoloSuggerito("x".repeat(120))).toHaveLength(80);
  });

  it("un errore vuoto non dà titolo", () => {
    expect(titoloSuggerito("  \n \n")).toBe("");
  });
});

describe("controllaBug", () => {
  it("un bug con i quattro campi obbligatori non ha errori", () => {
    expect(controllaBug(BUG_COMPLETO)).toEqual({});
  });

  it("segnala tutti e quattro i campi obbligatori mancanti", () => {
    const errori = controllaBug({ ...BUG_COMPLETO, errore: "", causa: "", soluzione: "", tecnologie: [] });
    expect(Object.keys(errori).sort()).toEqual(["causa", "errore", "soluzione", "tecnologie"]);
  });

  it("un campo fatto solo di spazi conta come vuoto", () => {
    expect(controllaBug({ ...BUG_COMPLETO, causa: "   \n  " })).toHaveProperty("causa");
  });

  it("il titolo vuoto è permesso", () => {
    expect(controllaBug({ ...BUG_COMPLETO, titolo: "" })).not.toHaveProperty("titolo");
  });
});
