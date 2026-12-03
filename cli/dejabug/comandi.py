import sys
from contextlib import suppress
from typing import Annotated

import typer

from dejabug.api import ErroreApi, cerca_bug, chiedi_token, registra_ripetizione
from dejabug.schermo import mostra_bug, mostra_risultati, stampa
from dejabug.sessione import salva_token

app = typer.Typer(help="Ritrova gli errori che hai già risolto.", no_args_is_help=True, add_completion=False)


def leggi_errore() -> str:
    if sys.stdin.isatty():
        stampa("Incolla l'errore, poi premi Invio e Ctrl+D:")
        return sys.stdin.read()
    errore = sys.stdin.read()
    with suppress(OSError):
        sys.stdin = open("/dev/tty")
    return errore


def scegli(bugs: list[dict]) -> dict | None:
    while True:
        scelta = typer.prompt("\nQuale apri? (Invio = 1, q = esci)", default="1", show_default=False).strip()
        if scelta.lower() == "q":
            return None
        if scelta.isdecimal() and 1 <= int(scelta) <= len(bugs):
            return bugs[int(scelta) - 1]
        stampa(f"Scrivi un numero da 1 a {len(bugs)}, oppure q", fg="yellow")


@app.command(help="Entra con email e password.")
def login() -> None:
    email = typer.prompt("Email")
    password = typer.prompt("Password", hide_input=True)
    salva_token(chiedi_token(email, password))
    stampa("Login fatto. Ora puoi usare: dejabug cerca", fg="green")


@app.command(help="Cerca un errore o una parola.", context_settings={"ignore_unknown_options": True})
def cerca(
    errore: Annotated[str | None, typer.Argument(help="Tra virgolette. Se manca, lo puoi incollare.")] = None,
) -> None:
    if errore is None:
        errore = leggi_errore()
    if not errore.strip():
        stampa("Non c'è niente da cercare", fg="red", err=True)
        raise typer.Exit(1)
    bugs = cerca_bug(errore)
    if not bugs:
        stampa("Nessun bug trovato, né tra i tuoi né tra quelli pubblici.")
        return
    mostra_risultati(bugs)
    bug = scegli(bugs)
    if bug is not None:
        mostra_bug(bug)
        registra_ripetizione(bug["id"])


def avvia() -> None:
    try:
        app()
    except ErroreApi as errore:
        stampa(str(errore), fg="red", err=True)
        sys.exit(1)
