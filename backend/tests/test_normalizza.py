import pytest

from app.normalizza import normalizza_errore, ultima_riga


def test_ultima_riga_salta_le_righe_vuote():
    assert ultima_riga("prima\n  seconda  \n\n   \n") == "seconda", \
        "ultima_riga prende l'ultima riga non vuota, senza spazi ai lati"


def test_normalizza_minuscolo():
    assert normalizza_errore("ModuleNotFoundError: No module named 'requests'") == \
        "modulenotfounderror: no module named 'requests'", \
        "L'errore normalizzato è tutto in minuscolo"


def test_normalizza_traceback_tiene_solo_ultima_riga():
    errore = (
        "Traceback (most recent call last):\n"
        '  File "/home/io/progetto/main.py", line 3, in <module>\n'
        "    import requests\n"
        "ModuleNotFoundError: No module named 'requests'\n\n"
    )
    assert normalizza_errore(errore) == "modulenotfounderror: no module named 'requests'", \
        "Del traceback resta solo l'ultima riga non vuota"


@pytest.mark.parametrize(
    "percorso",
    [
        "/Users/fede/corso/giorno-3/dati.csv",
        "C:\\Users\\fede\\dati.csv",
        "~/progetti/dati.csv",
        "./dati/dati.csv",
    ],
)
def test_normalizza_percorsi(percorso):
    errore = f"FileNotFoundError: [Errno 2] No such file or directory: '{percorso}'"
    assert normalizza_errore(errore) == \
        "filenotfounderror: [errno <n>] no such file or directory: '<percorso>'", \
        "I percorsi diventano <percorso>, anche tra virgolette"


def test_normalizza_indirizzo_di_memoria():
    assert normalizza_errore("<__main__.Gatto object at 0x10A3B2C40>") == \
        "<__main__.gatto object at <indirizzo>>", \
        "Gli indirizzi esadecimali diventano <indirizzo>"


def test_normalizza_numeri():
    assert normalizza_errore('File "main.py", line 42, in <module>') == \
        'file "main.py", line <n>, in <module>', \
        "I numeri isolati diventano <n>"


def test_normalizza_tiene_i_numeri_attaccati_alle_parole():
    assert normalizza_errore("ModuleNotFoundError: No module named 'python3'") == \
        "modulenotfounderror: no module named 'python3'", \
        "Un numero attaccato a una parola fa parte del nome e resta"


def test_normalizza_barra_da_sola_non_e_un_percorso():
    assert normalizza_errore("TypeError: unsupported operand type(s) for /: 'int' and 'str'") == \
        "typeerror: unsupported operand type(s) for /: 'int' and 'str'", \
        "Una barra senza un nome dopo non è un percorso"


def test_normalizza_stesso_errore_in_due_progetti():
    primo = 'FileNotFoundError: [Errno 2] No such file or directory: "/Users/fede/corso/dati.csv"'
    secondo = 'FileNotFoundError: [Errno 2] No such file or directory: "/Users/fede/dejabug/backend/dati.csv"'
    assert normalizza_errore(primo) == normalizza_errore(secondo), \
        "Lo stesso errore nato in due cartelle diverse si normalizza allo stesso modo"
