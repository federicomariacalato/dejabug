import { chiamaFastapi, giraAlBrowser } from "@/lib/api";
import { salvaToken } from "@/lib/sessione";

export async function POST(request) {
  const risposta = await chiamaFastapi("/login", { metodo: "POST", corpo: await request.text() });
  if (!risposta.ok) {
    return giraAlBrowser(risposta);
  }
  const { access_token } = await risposta.json();
  await salvaToken(access_token);
  return new Response(null, { status: 204 });
}
