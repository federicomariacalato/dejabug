import os

import httpx

from dejabug.sessione import leggi_token

INDIRIZZO = os.environ.get("DEJABUG_API_URL", "https://dejabug-api.vercel.app").rstrip("/")
ATTESA_SECONDI = 60
LUNGHEZZA_RICERCA = 2000


class ErroreApi(Exception):
    pass


def chiama(metodo: str, percorso: str, se_negato: str, **opzioni):
    try:
        risposta = httpx.request(metodo, f"{INDIRIZZO}{percorso}", timeout=ATTESA_SECONDI, **opzioni)
    except httpx.RequestError:
        raise ErroreApi(f"Il backend non risponde all'indirizzo {INDIRIZZO}. È acceso?") from None
    if risposta.status_code == 401:
        raise ErroreApi(se_negato)
    if not risposta.is_success:
        raise ErroreApi(f"Il backend ha risposto con l'errore {risposta.status_code}")
    return risposta.json()


def chiama_con_token(metodo: str, percorso: str, **opzioni):
    token = leggi_token()
    if token is None:
        raise ErroreApi("Non hai fatto il login. Scrivi: dejabug login")
    return chiama(
        metodo,
        percorso,
        se_negato="Il login è scaduto. Scrivi: dejabug login",
        headers={"Authorization": f"Bearer {token}"},
        **opzioni,
    )


def chiedi_token(email: str, password: str) -> str:
    dati = {"email": email, "password": password}
    return chiama("POST", "/login", se_negato="Email o password sbagliate", json=dati)["access_token"]


def cerca_bug(errore: str) -> list[dict]:
    return chiama_con_token("GET", "/bug/cerca", params={"q": errore.strip()[-LUNGHEZZA_RICERCA:]})


def registra_ripetizione(bug_id: int) -> None:
    chiama_con_token("POST", f"/bug/{bug_id}/ripetizioni")
