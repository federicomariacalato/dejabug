import { chiamaFastapi, giraAlBrowser } from "@/lib/api";
import { salvaToken } from "@/lib/sessione";

export async function POST(request) {
  const corpo = await request.text();
  const registrazione = await chiamaFastapi("/utenti", { metodo: "POST", corpo });
  if (!registrazione.ok) {
    return giraAlBrowser(registrazione);
  }

  const { email, password } = JSON.parse(corpo);
  const login = await chiamaFastapi("/login", {
    metodo: "POST",
    corpo: JSON.stringify({ email, password }),
  });
  if (!login.ok) {
    return giraAlBrowser(login);
  }
  const { access_token } = await login.json();
  await salvaToken(access_token);
  return new Response(null, { status: 204 });
}
