import pytest

from app.normalizza import normalizza_errore

ALTRO = 2


def traceback_modulo(modulo, percorso="/Users/fede/corso/giorno-3/main.py", riga=3):
    return (
        "Traceback (most recent call last):\n"
        f'  File "{percorso}", line {riga}, in <module>\n'
        f"    import {modulo}\n"
        f"ModuleNotFoundError: No module named '{modulo}'"
    )


def crea(client, **campi):
    dati = {
        "errore": traceback_modulo("requests"),
        "causa": "Il venv non era attivo",
        "soluzione": "source .venv/bin/activate",
        "tecnologie": ["python"],
    }
    risposta = client.post("/bug", json={**dati, **campi})
    assert risposta.status_code == 201, "POST /bug risponde 201"
    return risposta.json()


def cerca(client, q):
    risposta = client.get("/bug/cerca", params={"q": q})
    assert risposta.status_code == 200, "GET /bug/cerca risponde 200"
    return risposta.json()


def test_cerca_stesso_errore_nato_in_un_altro_progetto(client):
    bug = crea(client)
    altro_progetto = traceback_modulo("requests", percorso="C:\\progetti\\dejabug\\app.py", riga=99)
    risultati = cerca(client, altro_progetto)
    assert [r["id"] for r in risultati] == [bug["id"]], \
        "Lo stesso errore con un altro percorso e un'altra riga si ritrova"


def test_cerca_solo_ultima_riga_dell_errore(client):
    bug = crea(client)
    risultati = cerca(client, "ModuleNotFoundError: No module named 'requests'")
    assert [r["id"] for r in risultati] == [bug["id"]], \
        "Basta incollare l'ultima riga dell'errore"


def test_cerca_non_confonde_moduli_diversi(client):
    crea(client, errore=traceback_modulo("pandas"))
    risultati = cerca(client, traceback_modulo("requests"))
    assert risultati == [], \
        "pandas e requests hanno similarity 0,71: sotto la soglia non devono confondersi"


def test_cerca_dal_piu_simile(client):
    piu_simile = crea(client, errore=traceback_modulo("requests"))
    meno_simile = crea(client, errore="ModuleNotFoundError: No module named 'requests.adapters'")
    risultati = cerca(client, "ModuleNotFoundError: No module named 'requests'")
    assert [r["id"] for r in risultati] == [piu_simile["id"], meno_simile["id"]], \
        "I risultati vanno dal più simile al meno simile"


@pytest.mark.parametrize("campo", ["titolo", "errore", "causa", "soluzione"])
def test_cerca_parola_in_ogni_campo(client, campo):
    bug = crea(client, **{campo: "Colpa del file Pyproject.toml"})
    crea(client, errore="fatal: not a git repository", titolo="", causa="cartella sbagliata", soluzione="cd")
    risultati = cerca(client, "pyproject")
    assert [r["id"] for r in risultati] == [bug["id"]], \
        f"Una parola si cerca anche nel campo {campo}"


@pytest.mark.parametrize("parola", ["venv", "VENV", "Venv"])
def test_cerca_parola_senza_badare_alle_maiuscole(client, parola):
    bug = crea(client)
    risultati = cerca(client, parola)
    assert [r["id"] for r in risultati] == [bug["id"]], \
        "La parola si trova senza badare a maiuscole e minuscole"


def test_cerca_trattino_basso_non_e_un_jolly(client):
    bug = crea(client, causa="Mancava la colonna user_id")
    crea(client, causa="Mancava la colonna userXid")
    risultati = cerca(client, "user_id")
    assert [r["id"] for r in risultati] == [bug["id"]], \
        "In ILIKE _ vale una lettera qualsiasi: con autoescape si cerca il carattere vero"


def test_cerca_non_mostra_i_bug_privati_degli_altri(client, sql):
    mio = crea(client)
    errore = traceback_modulo("requests")
    sql(
        "INSERT INTO bug (utente_id, titolo, errore, causa, soluzione, errore_normalizzato) "
        "VALUES (%s, 'Il bug di un altro', %s, 'venv', 'venv', %s)",
        (ALTRO, errore, normalizza_errore(errore)),
    )
    assert [r["id"] for r in cerca(client, errore)] == [mio["id"]], \
        "Cercando un errore non compaiono i bug privati degli altri"
    assert [r["id"] for r in cerca(client, "venv")] == [mio["id"]], \
        "Cercando una parola non compaiono i bug privati degli altri"


def test_cerca_nessun_risultato(client):
    crea(client)
    assert cerca(client, "zzz") == [], "Se non trova niente restituisce una lista vuota"


def test_cerca_risponde_come_elenco_bug(client):
    crea(client, tecnologie=["Python", "pip"])
    assert cerca(client, "venv") == client.get("/bug").json(), \
        "Ogni risultato ha la stessa forma di un bug di GET /bug"


def test_cerca_non_e_letto_come_id(client):
    risposta = client.get("/bug/cerca", params={"q": "venv"})
    assert risposta.status_code == 200, \
        "/bug/cerca va dichiarata prima di /bug/{bug_id}, altrimenti 'cerca' è letto come un id"


@pytest.mark.parametrize("parametri", [{}, {"q": ""}, {"q": "   "}])
def test_cerca_senza_testo(client, parametri):
    risposta = client.get("/bug/cerca", params=parametri)
    assert risposta.status_code == 422, "Senza testo da cercare la risposta è 422"
