import shutil
import unicodedata

import typer

RIENTRO = "    "


def pulisci(testo: str) -> str:
    return "".join(c for c in testo if c in "\n\t" or unicodedata.category(c) != "Cc")


def stampa(testo: str, **stile) -> None:
    typer.secho(pulisci(testo), **stile)


def una_riga(testo: str) -> str:
    spazio = shutil.get_terminal_size().columns - len(RIENTRO)
    riga = " ".join(testo.split())
    return riga if len(riga) <= spazio else riga[: spazio - 1] + "…"


def etichette(bug: dict) -> list[str]:
    autore = [] if bug["mio"] else [f"di {bug['autore']}"]
    tipo = [bug["tipo_errore"]] if bug["tipo_errore"] else []
    pubblico = ["pubblico"] if bug["pubblico"] else []
    return autore + pubblico + tipo + bug["tecnologie"]


def mostra_risultati(bugs: list[dict]) -> None:
    gruppo = None
    for numero, bug in enumerate(bugs, start=1):
        gruppo_del_bug = "I MIEI BUG" if bug["mio"] else "BUG PUBBLICI DI ALTRI"
        if gruppo_del_bug != gruppo:
            gruppo = gruppo_del_bug
            stampa(f"\n{gruppo}", fg="cyan")
        stampa(f"{numero:>2}. {una_riga(bug['titolo'])}", bold=True)
        stampa(RIENTRO + una_riga(bug["soluzione"]))
        ripetizioni = f"ripetizioni: {bug['ripetizioni']}"
        stampa(RIENTRO + una_riga(" · ".join([ripetizioni, *etichette(bug)])), dim=True)


def mostra_bug(bug: dict) -> None:
    stampa(f"\n{bug['titolo']}", bold=True)
    stampa(" · ".join(etichette(bug)), dim=True)
    for campo in ("errore", "causa", "soluzione"):
        stampa(f"\n{campo.upper()}", fg="cyan")
        stampa(bug[campo])
