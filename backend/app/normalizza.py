import re

PERCORSO = re.compile(r"(?:\b[a-z]:)?(?:[\w.~-]*[/\\])+[\w.-]+")
INDIRIZZO = re.compile(r"0x[0-9a-f]+")
NUMERO = re.compile(r"\b\d+\b")


def ultima_riga(errore: str) -> str:
    righe = [riga.strip() for riga in errore.splitlines() if riga.strip()]
    return righe[-1]


def normalizza_errore(errore: str) -> str:
    riga = ultima_riga(errore).lower()
    riga = PERCORSO.sub("<percorso>", riga)
    riga = INDIRIZZO.sub("<indirizzo>", riga)
    riga = NUMERO.sub("<n>", riga)
    return riga
