import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import PaginaStatistiche from "@/app/(diario)/statistiche/page";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function disegna({ ripetuti, tipi }) {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 800, 200));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    "fetch",
    vi.fn(async (percorso) => new Response(JSON.stringify(percorso.endsWith("/ripetuti") ? ripetuti : tipi))),
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PaginaStatistiche />
    </QueryClientProvider>,
  );
}

describe("Statistiche", () => {
  it("ogni errore ripetuto ha il suo numero e porta al bug, anche con due titoli uguali", async () => {
    disegna({
      ripetuti: [
        { id: 3, titolo: "KeyError: 'nome'", tipo_errore: "KeyError", ripetizioni: 5 },
        { id: 4, titolo: "KeyError: 'nome'", tipo_errore: "KeyError", ripetizioni: 2 },
      ],
      tipi: [],
    });

    const link = await screen.findAllByRole("link", { name: "KeyError: 'nome'" });
    expect(link.map((l) => l.getAttribute("href"))).toEqual(["/bug/3", "/bug/4"]);
    const numeri = [...document.querySelectorAll(".recharts-label-list text")];
    expect(numeri.map((n) => n.textContent)).toEqual(["5", "2"]);
  });

  it("i bug senza tipo di errore compaiono come Senza tipo", async () => {
    disegna({
      ripetuti: [],
      tipi: [
        { tipo_errore: "TypeError", ripetizioni: 4 },
        { tipo_errore: null, ripetizioni: 1 },
      ],
    });

    expect(await screen.findByText("Senza tipo")).toBeTruthy();
    expect(screen.getByText("TypeError")).toBeTruthy();
  });

  it("senza ripetizioni un messaggio spiega cosa comparirà", async () => {
    disegna({ ripetuti: [], tipi: [] });

    expect(await screen.findByText("Nessun errore ripetuto, per ora.")).toBeTruthy();
    expect(await screen.findByText(/Registra un bug o aprine uno dalla ricerca/)).toBeTruthy();
  });
});
