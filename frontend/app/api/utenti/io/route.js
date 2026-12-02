import { chiamaFastapi, giraAlBrowser } from "@/lib/api";
import { cancellaToken, leggiToken } from "@/lib/sessione";

export async function GET() {
  return giraAlBrowser(await chiamaFastapi("/utenti/io", { token: await leggiToken() }));
}

export async function DELETE(request) {
  const risposta = await chiamaFastapi("/utenti/io", {
    metodo: "DELETE",
    corpo: await request.text(),
    token: await leggiToken(),
  });
  if (risposta.status === 204) {
    await cancellaToken();
  }
  return giraAlBrowser(risposta);
}
