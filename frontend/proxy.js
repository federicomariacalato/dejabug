import { NextResponse } from "next/server";

const API_SENZA_LOGIN = ["/api/login", "/api/registrazione"];

export function proxy(request) {
  const { pathname } = request.nextUrl;
  const modificaDati = !["GET", "HEAD"].includes(request.method);
  const sitoDiPartenza = URL.parse(request.headers.get("origin"))?.host;
  if (modificaDati && sitoDiPartenza !== request.headers.get("host")) {
    return Response.json({ detail: "Richiesta da un altro sito" }, { status: 403 });
  }

  const conLogin = request.cookies.has("dejabug_token");
  if (pathname.startsWith("/api/")) {
    if (!conLogin && !API_SENZA_LOGIN.includes(pathname)) {
      return Response.json({ detail: "Login richiesto" }, { status: 401 });
    }
    return NextResponse.next();
  }
  if (!conLogin && pathname !== "/accesso") {
    return NextResponse.redirect(new URL("/accesso", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
