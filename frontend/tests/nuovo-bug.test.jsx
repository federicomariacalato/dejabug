import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import PaginaNuovoBug from "@/app/(diario)/bug/nuovo/page";
import { FornitoreBozza } from "@/components/bozza-bug";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  push.mockClear();
});

async function compilaESalva(rispostaDelSalvataggio) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_, opzioni) =>
      opzioni.method === "POST" ? rispostaDelSalvataggio : new Response(JSON.stringify(["python"]), { status: 200 }),
    ),
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <FornitoreBozza>
        <PaginaNuovoBug />
      </FornitoreBozza>
    </QueryClientProvider>,
  );
  const utente = userEvent.setup();
  await utente.type(screen.getByLabelText(/Messaggio d'errore/), "KeyError: 'nome'");
  await utente.type(screen.getByLabelText(/Causa/), "La causa");
  await utente.type(screen.getByLabelText(/Soluzione/), "La soluzione");
  await utente.type(screen.getByLabelText(/Tecnologie/), "python");
  await utente.click(await screen.findByRole("option", { name: "python" }));
  await utente.click(screen.getByRole("button", { name: "Salva il bug" }));
}

describe("Nuovo bug", () => {
  it("dopo il salvataggio il form torna vuoto", async () => {
    await compilaESalva(new Response(JSON.stringify({ id: 7 }), { status: 201 }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/bug/7"));
    await waitFor(() => expect(screen.getByLabelText(/Messaggio d'errore/).value).toBe(""));
    expect(screen.getByLabelText(/Causa/).value).toBe("");
    expect(screen.getByLabelText(/Soluzione/).value).toBe("");
  });

  it("se il salvataggio non riesce il testo resta nel form", async () => {
    await compilaESalva(new Response(JSON.stringify({ detail: "Errore del server" }), { status: 500 }));

    expect(await screen.findByText(/Il bug non è stato salvato/)).toBeTruthy();
    expect(screen.getByLabelText(/Messaggio d'errore/).value).toBe("KeyError: 'nome'");
    expect(push).not.toHaveBeenCalled();
  });
});
