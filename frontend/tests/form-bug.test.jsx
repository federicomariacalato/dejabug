import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FormBug } from "@/components/bug/FormBug";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const BUG = { id: 3, titolo: "t", errore: "e", causa: "c", soluzione: "s", tecnologie: ["git"], pubblico: false };

let fetchFinto;

beforeEach(() => {
  fetchFinto = vi.fn().mockResolvedValue(new Response(JSON.stringify(["python"]), { status: 200 }));
  vi.stubGlobal("fetch", fetchFinto);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  push.mockReset();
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

  it("se cade la rete durante il salvataggio il testo resta nel form", async () => {
    const utente = disegna({ bug: BUG });
    fetchFinto.mockRejectedValue(new TypeError("Failed to fetch"));

    await utente.type(screen.getByLabelText(/Causa/), " più lunga");
    await utente.click(screen.getByRole("button", { name: "Salva il bug" }));

    expect(await screen.findByText(/Il bug non è stato salvato/)).toBeTruthy();
    expect(screen.getByLabelText(/Causa/).value).toBe("c più lunga");
  });

  it("finché la pagina non cambia un secondo click non salva di nuovo", async () => {
    let paginaCambiata;
    push.mockReturnValue(new Promise((fatto) => (paginaCambiata = fatto)));
    const utente = disegna({ bug: BUG });
    fetchFinto.mockImplementation(
      async (_, opzioni) => new Response(JSON.stringify(opzioni.method === "PUT" ? BUG : ["git"]), { status: 200 }),
    );

    await utente.click(screen.getByRole("button", { name: "Salva il bug" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/bug/3"));
    await utente.click(screen.getByRole("button", { name: /Salva/ }));

    expect(chiamateDiSalvataggio()).toHaveLength(1);
    await act(async () => paginaCambiata());
  });
});
