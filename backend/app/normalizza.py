import re

PERCORSO = re.compile(r"(?<![\w.~/\\-])(?:\b[a-z]:)?(?:[\w.~-]*+[/\\])++[\w.-]+")
INDIRIZZO = re.compile(r"0x[0-9a-f]+")
NUMERO = re.compile(r"\b\d+\b")
ECCEZIONE = re.compile(r"\b(?:\w+\.)*(\w+(?:Error|Exception|Warning))\b")
PREFISSO = re.compile(r"^(Error|Exception|fatal|error|warning):")


def ultima_riga(errore: str) -> str:
    righe = [riga.strip() for riga in errore.splitlines() if riga.strip()]
    return righe[-1]


def normalizza_errore(errore: str) -> str:
    riga = ultima_riga(errore).lower()
    riga = PERCORSO.sub("<percorso>", riga)
    riga = INDIRIZZO.sub("<indirizzo>", riga)
    riga = NUMERO.sub("<n>", riga)
    return riga


def trova_tipo_errore(errore: str) -> str | None:
    riga = ultima_riga(errore)
    trovato = ECCEZIONE.search(riga) or PREFISSO.match(riga)
    if trovato is None:
        return None
    return trovato.group(1)
