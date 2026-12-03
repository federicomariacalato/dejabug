import { focusManager, useQuery } from "@tanstack/react-query";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PaginaModificaBug from "@/app/(diario)/bug/[id]/modifica/page";
import { FornitoreQuery } from "@/components/fornitore-query";
import { richiesta } from "@/lib/richiesta";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), bfcacheId: "apertura" }));

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "3" }),
  useRouter: () => router,
}));

const RISPOSTE = {
  "/api/utenti/io": { nome: "Io", email: "io@dejabug.test" },
  "/api/tecnologie": ["python"],
  "/api/bug/3": {
    id: 3,
    titolo: "Il titolo",
    errore: "KeyError: 'nome'",
    causa: "La causa",
    soluzione: "La soluzione",
    tecnologie: ["python"],
    pubblico: false,
    mio: true,
  },
};

let scaduta;

beforeEach(() => {
  scaduta = false;
  router.replace.mockClear();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (percorso, opzioni) => {
      if (percorso === "/api/login") {
        if (JSON.parse(opzioni.body).password !== "giusta") {
          return new Response(JSON.stringify({ detail: "Email o password sbagliate" }), { status: 401 });
        }
        scaduta = false;
        return new Response(null, { status: 204 });
      }
      return scaduta
        ? new Response(JSON.stringify({ detail: "Login richiesto" }), { status: 401 })
        : new Response(JSON.stringify(RISPOSTE[percorso]), { status: 200 });
    }),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  focusManager.setFocused(undefined);
});

function NomeUtente() {
  const io = useQuery({ queryKey: ["io"], queryFn: () => richiesta("/utenti/io") });
  return <p>{io.data?.nome}</p>;
}

async function scriviEFaiScadere() {
  render(
    <FornitoreQuery>
      <NomeUtente />
      <PaginaModificaBug />
    </FornitoreQuery>,
  );
  const utente = userEvent.setup();
  await screen.findByText("Io");
  await utente.type(await screen.findByLabelText(/Causa/), " scritta a metà");
  scaduta = true;
  act(() => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
  });
  await screen.findByText("La sessione è scaduta");
  return utente;
}

describe("Sessione scaduta", () => {
  it("rientrando con la password la finestra si chiude e il testo è ancora nel form", async () => {
    const utente = await scriviEFaiScadere();

    await utente.type(screen.getByLabelText("Password"), "giusta");
    await utente.click(screen.getByRole("button", { name: "Rientra" }));

    await waitFor(() => expect(screen.queryByText("La sessione è scaduta")).toBeNull());
    expect(screen.getByLabelText(/Causa/).value).toBe("La causa scritta a metà");
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("con la password sbagliata la finestra resta aperta e lo dice", async () => {
    const utente = await scriviEFaiScadere();

    await utente.type(screen.getByLabelText("Password"), "sbagliata");
    await utente.click(screen.getByRole("button", { name: "Rientra" }));

    expect(await screen.findByText("Email o password sbagliate")).toBeTruthy();
    expect(screen.getByText("La sessione è scaduta")).toBeTruthy();
  });

  it("se non si sa chi era dentro si va alla pagina di accesso", async () => {
    scaduta = true;
    render(
      <FornitoreQuery>
        <NomeUtente />
      </FornitoreQuery>,
    );

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/accesso"));
    expect(screen.queryByText("La sessione è scaduta")).toBeNull();
  });
});
