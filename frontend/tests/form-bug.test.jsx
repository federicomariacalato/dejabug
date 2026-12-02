import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FormBug } from "@/components/form-bug";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

let fetchFinto;

beforeEach(() => {
  fetchFinto = vi.fn().mockResolvedValue(new Response(JSON.stringify(["python"]), { status: 200 }));
  vi.stubGlobal("fetch", fetchFinto);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function disegna(props = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <FormBug {...props} />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

function chiamateDiSalvataggio() {
  return fetchFinto.mock.calls.filter(([, opzioni]) => opzioni?.method === "POST" || opzioni?.method === "PUT");
}

describe("FormBug", () => {
  it("salvando il form vuoto segnala i quattro campi obbligatori e non manda niente", async () => {
    const utente = disegna();

    await utente.click(screen.getByRole("button", { name: "Salva il bug" }));

    expect(screen.getByText("Incolla il messaggio d'errore")).toBeTruthy();
    expect(screen.getByText(/Scrivi la causa/)).toBeTruthy();
    expect(screen.getByText("Scrivi come l'hai risolto")).toBeTruthy();
    expect(screen.getByText("Aggiungi almeno una tecnologia")).toBeTruthy();
    expect(chiamateDiSalvataggio()).toHaveLength(0);
  });

  it("il titolo suggerito è l'ultima riga dell'errore scritto", async () => {
    const utente = disegna();

    await utente.type(screen.getByLabelText(/Messaggio d'errore/), "riga uno\nKeyError: 'nome'");

    expect(screen.getByLabelText("Titolo").getAttribute("placeholder")).toBe("KeyError: 'nome'");
  });

  it("accendere Rendi pubblico apre l'avviso e l'interruttore resta spento", async () => {
    const utente = disegna();
    const interruttore = screen.getByRole("switch", { name: "Rendi pubblico" });

    await utente.click(interruttore);

    expect(await screen.findByText("Prima di renderlo pubblico")).toBeTruthy();
    expect(interruttore.getAttribute("aria-checked")).toBe("false");
  });

  it("con Ho controllato il bug diventa pubblico", async () => {
    const utente = disegna();
    const interruttore = screen.getByRole("switch", { name: "Rendi pubblico" });

    await utente.click(interruttore);
    await utente.click(await screen.findByRole("button", { name: "Ho controllato, rendi pubblico" }));

    expect(interruttore.getAttribute("aria-checked")).toBe("true");
  });

  it("con Lascia privato il bug resta privato", async () => {
    const utente = disegna();
    const interruttore = screen.getByRole("switch", { name: "Rendi pubblico" });

    await utente.click(interruttore);
    await utente.click(await screen.findByRole("button", { name: "Lascia privato" }));

    expect(interruttore.getAttribute("aria-checked")).toBe("false");
  });

  it("spegnere un bug pubblico non chiede conferma", async () => {
    const utente = disegna({
      bug: { id: 3, titolo: "t", errore: "e", causa: "c", soluzione: "s", tecnologie: ["git"], pubblico: true },
    });
    const interruttore = screen.getByRole("switch", { name: "Rendi pubblico" });

    await utente.click(interruttore);

    expect(interruttore.getAttribute("aria-checked")).toBe("false");
    expect(screen.queryByText("Prima di renderlo pubblico")).toBeNull();
  });

  it("modificando un bug i campi arrivano già compilati", () => {
    disegna({
      bug: { id: 3, titolo: "Il mio titolo", errore: "fatal: x", causa: "La causa", soluzione: "La soluzione", tecnologie: ["git"], pubblico: false },
    });

    expect(screen.getByLabelText(/Messaggio d'errore/).value).toBe("fatal: x");
    expect(screen.getByLabelText("Titolo").value).toBe("Il mio titolo");
    expect(screen.getByLabelText(/Causa/).value).toBe("La causa");
    expect(screen.getByLabelText(/Soluzione/).value).toBe("La soluzione");
    expect(screen.getByText("git")).toBeTruthy();
  });
});
