// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "@/proxy";

const SITO = "http://localhost:3000";

function richiesta(percorso, { metodo = "GET", conCookie = false, origine = SITO } = {}) {
  const intestazioni = { host: "localhost:3000" };
  if (conCookie) {
    intestazioni.cookie = "dejabug_token=un-token";
  }
  if (metodo !== "GET") {
    intestazioni.origin = origine;
  }
  return new NextRequest(`${SITO}${percorso}`, { method: metodo, headers: intestazioni });
}

describe("proxy", () => {
  it("una pagina senza cookie rimanda all'accesso", () => {
    const risposta = proxy(richiesta("/"));
    expect(risposta.status).toBe(307);
    expect(risposta.headers.get("location")).toBe(`${SITO}/accesso`);
  });

  it("la pagina di accesso si apre senza cookie", () => {
    expect(proxy(richiesta("/accesso")).headers.get("x-middleware-next")).toBe("1");
  });

  it("una pagina con il cookie si apre", () => {
    expect(proxy(richiesta("/bug/1", { conCookie: true })).headers.get("x-middleware-next")).toBe("1");
  });

  it("le API senza cookie rispondono 401", async () => {
    const risposta = proxy(richiesta("/api/bug"));
    expect(risposta.status).toBe(401);
    expect(await risposta.json()).toEqual({ detail: "Login richiesto" });
  });

  it("login e registrazione passano senza cookie", () => {
    for (const percorso of ["/api/login", "/api/registrazione"]) {
      expect(proxy(richiesta(percorso, { metodo: "POST" })).headers.get("x-middleware-next")).toBe("1");
    }
  });

  it("una modifica che arriva da un altro sito risponde 403", () => {
    const risposta = proxy(richiesta("/api/bug/1", { metodo: "DELETE", conCookie: true, origine: "https://sito-cattivo.example" }));
    expect(risposta.status).toBe(403);
  });

  it("una modifica senza un Origin valido risponde 403", () => {
    for (const origine of [{}, { origin: "null" }]) {
      const intestazioni = { host: "localhost:3000", cookie: "dejabug_token=x", ...origine };
      const senzaOrigine = new NextRequest(`${SITO}/api/esci`, { method: "POST", headers: intestazioni });
      expect(proxy(senzaOrigine).status).toBe(403);
    }
  });

  it("con un dominio vero il login passa, anche se Next vede localhost", () => {
    const online = new NextRequest(`${SITO}/api/login`, {
      method: "POST",
      headers: { host: "dejabug.example", origin: "https://dejabug.example" },
    });
    expect(proxy(online).headers.get("x-middleware-next")).toBe("1");
  });
});
