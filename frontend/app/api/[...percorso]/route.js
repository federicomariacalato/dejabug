import { chiamaFastapi, giraAlBrowser } from "@/lib/api";
import { leggiToken } from "@/lib/sessione";

async function inoltra(request) {
  const percorso = request.nextUrl.pathname.replace(/^\/api/, "") + request.nextUrl.search;
  const risposta = await chiamaFastapi(percorso, {
    metodo: request.method,
    corpo: await request.text(),
    token: await leggiToken(),
  });
  return giraAlBrowser(risposta);
}

export { inoltra as GET, inoltra as POST, inoltra as PUT, inoltra as DELETE };
