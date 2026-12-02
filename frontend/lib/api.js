import "server-only";

export async function chiamaFastapi(percorso, { metodo = "GET", corpo, token } = {}) {
  const intestazioni = {};
  if (corpo) {
    intestazioni["Content-Type"] = "application/json";
  }
  if (token) {
    intestazioni.Authorization = `Bearer ${token}`;
  }
  return fetch(`${process.env.API_URL}${percorso}`, {
    method: metodo,
    headers: intestazioni,
    body: corpo || undefined,
  });
}

export function giraAlBrowser(risposta) {
  const intestazioni = {};
  const tipo = risposta.headers.get("content-type");
  if (tipo) {
    intestazioni["Content-Type"] = tipo;
  }
  return new Response(risposta.body, { status: risposta.status, headers: intestazioni });
}
