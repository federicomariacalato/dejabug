import "server-only";
import { cookies } from "next/headers";

export const NOME_COOKIE = "dejabug_token";

export function scadenzaToken(token) {
  const parteCentrale = token.split(".")[1];
  const dati = JSON.parse(Buffer.from(parteCentrale, "base64url").toString());
  return new Date(dati.exp * 1000);
}

export async function salvaToken(token) {
  const archivio = await cookies();
  archivio.set(NOME_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: scadenzaToken(token),
  });
}

export async function leggiToken() {
  const archivio = await cookies();
  return archivio.get(NOME_COOKIE)?.value ?? null;
}

export async function cancellaToken() {
  const archivio = await cookies();
  archivio.delete(NOME_COOKIE);
}
