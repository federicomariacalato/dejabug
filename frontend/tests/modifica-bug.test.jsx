import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PaginaModificaBug from "@/app/(diario)/bug/[id]/modifica/page";

const navigazione = vi.hoisted(() => ({ push: vi.fn(), bfcacheId: "prima apertura" }));

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "3" }),
  useRouter: () => navigazione,
}));

const BUG = {
  id: 3,
  titolo: "Il titolo",
  errore: "KeyError: 'nome'",
  causa: "La causa",
  soluzione: "La soluzione",
  tecnologie: ["python"],
  pubblico: false,
  mio: true,
};

let letture;

beforeEach(() => {
  navigazione.bfcacheId = "prima apertura";
  navigazione.push.mockClear();
  letture = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (percorso, opzioni) => {
      if (opzioni.method === "PUT") {
        return new Response(JSON.stringify({ ...BUG, ...JSON.parse(opzioni.body) }), { status: 200 });
      }
      if (percorso === "/api/tecnologie") {
        return new Response(JSON.stringify(["python"]), { status: 200 });
      }
      letture += 1;
      return letture === 1 ? new Response(JSON.stringify(BUG), { status: 200 }) : new Promise(() => {});
    }),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function apriModifica() {
  const queryClient = new QueryClient();
  const disegna = () => (
    <QueryClientProvider client={queryClient}>
      <PaginaModificaBug />
    </QueryClientProvider>
  );
  const { rerender } = render(disegna());
  return function riapri() {
    navigazione.bfcacheId = "seconda apertura";
    rerender(disegna());
  };
}

describe("Modifica il bug", () => {
  it("riaprendo la pagina le modifiche non salvate sono sparite e il bug resta privato", async () => {
    const riapri = apriModifica();
    const utente = userEvent.setup();
    await utente.type(await screen.findByLabelText(/Causa/), " scartata");
    await utente.click(screen.getByRole("switch", { name: "Rendi pubblico" }));
    await utente.click(await screen.findByRole("button", { name: "Ho controllato, rendi pubblico" }));

    riapri();

    expect(screen.getByLabelText(/Causa/).value).toBe("La causa");
    expect(screen.getByRole("switch", { name: "Rendi pubblico" }).getAttribute("aria-checked")).toBe("false");
  });

  it("riaprendo la pagina subito dopo un salvataggio ci sono i dati nuovi", async () => {
    const riapri = apriModifica();
    const utente = userEvent.setup();
    await utente.type(await screen.findByLabelText(/Causa/), " corretta");
    await utente.click(screen.getByRole("button", { name: "Salva il bug" }));
    await waitFor(() => expect(navigazione.push).toHaveBeenCalledWith("/bug/3"));

    riapri();

    expect(screen.getByLabelText(/Causa/).value).toBe("La causa corretta");
  });
});
