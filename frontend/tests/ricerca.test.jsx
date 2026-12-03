import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FornitoreBozza, useBozza } from "@/components/bug/BozzaBug";
import { Ricerca } from "@/components/ricerca/Ricerca";

const navigazione = vi.hoisted(() => ({ push: vi.fn(), percorso: "/" }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: navigazione.push }),
  usePathname: () => navigazione.percorso,
}));

vi.mock("next/link", () => ({
  default: ({ href, onClick, children }) => (
    <a
      href={href}
      onClick={(evento) => {
        evento.preventDefault();
        onClick?.(evento);
      }}
    >
      {children}
    </a>
  ),
}));

const MIO = {
  id: 1,
  titolo: "KeyError: 'nome'",
  tipo_errore: "KeyError",
  soluzione: "Usare get",
  tecnologie: ["python"],
  pubblico: false,
  mio: true,
  autore: "Io",
  ripetizioni: 2,
};
const DI_MARTA = { ...MIO, id: 2, titolo: "KeyError: 'email'", pubblico: true, mio: false, autore: "Marta" };

let fetchFinto;
let trovati;

beforeEach(() => {
  trovati = [MIO, DI_MARTA];
  navigazione.percorso = "/";
  navigazione.push.mockClear();
  fetchFinto = vi.fn(async (_, opzioni) =>
    opzioni.method === "POST"
      ? new Response(JSON.stringify({ id: 9 }), { status: 201 })
      : new Response(JSON.stringify(trovati), { status: 200 }),
  );
  vi.stubGlobal("fetch", fetchFinto);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  delete Element.prototype.getAnimations;
});

function ErroreDellaBozza() {
  return <output>{useBozza().errore}</output>;
}

async function cerca(testo, scorciatoia = "{Meta>}k{/Meta}") {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <FornitoreBozza>
        <Ricerca />
        <ErroreDellaBozza />
      </FornitoreBozza>
    </QueryClientProvider>,
  );
  const utente = userEvent.setup();
  await utente.keyboard(scorciatoia);
  await utente.click(await screen.findByLabelText("Errore o parola da cercare"));
  await utente.paste(testo);
  return utente;
}

function ripetizioniRegistrate() {
  return fetchFinto.mock.calls.filter(([, opzioni]) => opzioni.method === "POST").map(([percorso]) => percorso);
}

describe("Ricerca", () => {
  it("si apre anche con Ctrl+K", async () => {
    await cerca("keyerror", "{Control>}k{/Control}");

    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("un errore su più righe arriva al backend con gli a capo", async () => {
    const errore = "Traceback:\n  File \"a.py\", line 3\nKeyError: 'nome'";
    await cerca(errore);
    await screen.findByText(MIO.titolo);

    const indirizzo = new URL(fetchFinto.mock.calls.at(-1)[0], "http://localhost");
    expect(indirizzo.pathname).toBe("/api/bug/cerca");
    expect(indirizzo.searchParams.get("q")).toBe(errore);
  });

  it("di un errore troppo lungo cerca solo la fine", async () => {
    await cerca(`${"x".repeat(3000)}\nKeyError: 'nome'`);
    await screen.findByText(MIO.titolo);

    const q = new URL(fetchFinto.mock.calls.at(-1)[0], "http://localhost").searchParams.get("q");
    expect(q).toHaveLength(2000);
    expect(q.endsWith("\nKeyError: 'nome'")).toBe(true);
  });

  it("mostra i miei bug separati da quelli pubblici, con il nome dell'autore", async () => {
    await cerca("keyerror");

    const miei = (await screen.findByText("I miei bug")).closest("section");
    const pubblici = screen.getByText("Bug pubblici di altri").closest("section");
    expect(within(miei).getByText(MIO.titolo)).toBeTruthy();
    expect(within(pubblici).getByText(DI_MARTA.titolo)).toBeTruthy();
    expect(within(pubblici).getByText("pubblico · Marta")).toBeTruthy();
  });

  it("cercare senza aprire niente non registra ripetizioni", async () => {
    await cerca("keyerror");
    await screen.findByText(MIO.titolo);

    expect(ripetizioniRegistrate()).toEqual([]);
  });

  it("un doppio click mentre la finestra si chiude registra una sola ripetizione", async () => {
    Element.prototype.getAnimations = () => [{ finished: new Promise(() => {}) }];
    const utente = await cerca("keyerror");

    await utente.dblClick(await screen.findByText(DI_MARTA.titolo));

    expect(ripetizioniRegistrate()).toEqual(["/api/bug/2/ripetizioni"]);
  });

  it("Invio apre il primo risultato e registra la ripetizione", async () => {
    const utente = await cerca("keyerror");
    await screen.findByText(MIO.titolo);

    await utente.keyboard("{Enter}");

    expect(navigazione.push).toHaveBeenCalledWith("/bug/1");
    expect(ripetizioniRegistrate()).toEqual(["/api/bug/1/ripetizioni"]);
  });

  it("Invio prima che arrivino i risultati nuovi non apre quelli vecchi", async () => {
    const utente = await cerca("keyerror");
    await screen.findByText(MIO.titolo);

    await utente.keyboard(" email{Enter}");

    expect(navigazione.push).not.toHaveBeenCalled();
    expect(ripetizioniRegistrate()).toEqual([]);
  });

  it("senza risultati Registra porta al form con l'errore già compilato", async () => {
    trovati = [];
    const utente = await cerca("ZeroDivisionError: division by zero");

    await utente.click(await screen.findByRole("button", { name: "Registra questo errore" }));

    expect(navigazione.push).toHaveBeenCalledWith("/bug/nuovo");
    expect(screen.getByRole("status", { hidden: true }).textContent).toBe("ZeroDivisionError: division by zero");
  });

  it("senza risultati dal form del nuovo bug non tocca quello che sto scrivendo", async () => {
    trovati = [];
    navigazione.percorso = "/bug/nuovo";
    const utente = await cerca("ZeroDivisionError: division by zero");

    await utente.click(await screen.findByRole("button", { name: "Torna al form" }));

    expect(navigazione.push).not.toHaveBeenCalled();
    expect(screen.getByRole("status", { hidden: true }).textContent).toBe("");
  });
});
