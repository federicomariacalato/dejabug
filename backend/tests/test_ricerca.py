import pytest

from app.normalizza import normalizza_errore, trova_tipo_errore
from app.rotte.bug import MASSIMO_RISULTATI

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


def bug_di_un_altro(sql, errore, pubblico, causa="venv"):
    return sql(
        "INSERT INTO bug (utente_id, titolo, errore, causa, soluzione, errore_normalizzato, tipo_errore, pubblico) "
        "VALUES (%s, 'Il bug di un altro', %s, %s, 'una soluzione', %s, %s, %s) RETURNING id",
        (ALTRO, errore, causa, normalizza_errore(errore), trova_tipo_errore(errore), pubblico),
    )[0]["id"]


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
    bug_di_un_altro(sql, errore, pubblico=False)
    assert [r["id"] for r in cerca(client, errore)] == [mio["id"]], \
        "Cercando un errore non compaiono i bug privati degli altri"
    assert [r["id"] for r in cerca(client, "venv")] == [mio["id"]], \
        "Cercando una parola non compaiono i bug privati degli altri"


def test_cerca_mostra_i_bug_pubblici_degli_altri(client, sql):
    errore = traceback_modulo("requests")
    pubblico = bug_di_un_altro(sql, errore, pubblico=True)
    risultati = cerca(client, errore)
    assert [r["id"] for r in risultati] == [pubblico], "I bug pubblici degli altri compaiono nella ricerca"
    assert risultati[0]["pubblico"] is True, "Il risultato è segnato come pubblico"
    assert risultati[0]["mio"] is False, "Il risultato non è mio"
    assert risultati[0]["autore"] == "Altro", "Il risultato mostra il nome dell'autore"
    assert risultati[0]["tipo_errore"] == "ModuleNotFoundError", "Il risultato ha il suo tipo di errore"


def test_cerca_parola_nei_bug_pubblici_degli_altri(client, sql):
    pubblico = bug_di_un_altro(sql, "fatal: not a git repository", pubblico=True, causa="Cartella sbagliata")
    assert [r["id"] for r in cerca(client, "CARTELLA")] == [pubblico], \
        "Anche nei bug pubblici degli altri una parola si cerca senza badare alle maiuscole"


def test_cerca_prima_i_miei_poi_i_pubblici(client, sql):
    pubblico_identico = bug_di_un_altro(sql, traceback_modulo("requests"), pubblico=True)
    mio_meno_simile = crea(client, errore="ModuleNotFoundError: No module named 'requests.adapters'")
    risultati = cerca(client, traceback_modulo("requests"))
    assert [r["id"] for r in risultati] == [mio_meno_simile["id"], pubblico_identico], \
        "Prima i miei bug, anche se meno simili, poi quelli pubblici degli altri"


def test_cerca_pubblici_dal_piu_simile(client, sql):
    piu_simile = bug_di_un_altro(sql, traceback_modulo("requests"), pubblico=True)
    meno_simile = bug_di_un_altro(sql, "ModuleNotFoundError: No module named 'requests.adapters'", pubblico=True)
    risultati = cerca(client, traceback_modulo("requests"))
    assert [r["id"] for r in risultati] == [piu_simile, meno_simile], \
        "Anche tra i pubblici degli altri si va dal più simile"


def test_aprire_un_risultato_pubblico_conta_per_me(client, sql):
    bug_di_un_altro(sql, traceback_modulo("requests"), pubblico=True)
    risultato = cerca(client, "requests")[0]
    assert risultato["ripetizioni"] == 0, "Prima di aprirlo, per me il bug non ha ripetizioni"
    risposta = client.post(f"/bug/{risultato['id']}/ripetizioni")
    assert risposta.status_code == 201, "Un risultato pubblico si apre con POST /bug/{id}/ripetizioni"
    assert cerca(client, "requests")[0]["ripetizioni"] == 1, \
        "Dopo averlo aperto, il risultato ha una ripetizione: la mia"
    righe = sql("SELECT utente_id FROM ripetizione WHERE bug_id = %s", (risultato["id"],))
    assert [r["utente_id"] for r in righe] == [1], "L'apertura è a nome mio, non dell'autore"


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


@pytest.mark.parametrize(
    "parametri",
    [{}, {"q": ""}, {"q": "   "}, {"q": "\x1c"}, {"q": "\x1c\x1d\x1e\x1f"}, {"q": " \n \n "}],
)
def test_cerca_senza_testo(client, parametri):
    risposta = client.get("/bug/cerca", params=parametri)
    assert risposta.status_code == 422, "Senza testo da cercare la risposta è 422"


def test_cerca_testo_troppo_lungo(client):
    risposta = client.get("/bug/cerca", params={"q": "a" * 2001})
    assert risposta.status_code == 422, "Il testo da cercare ha al massimo 2000 caratteri: oltre, 422"
    assert cerca(client, "a" * 2000) == [], "Un testo di 2000 caratteri esatti si cerca"


def test_cerca_si_ferma_ai_primi_risultati_e_tiene_i_miei(client, sql):
    for _ in range(MASSIMO_RISULTATI):
        bug_di_un_altro(sql, traceback_modulo("requests"), pubblico=True)
    mio = crea(client)
    risultati = cerca(client, "venv")
    assert len(risultati) == MASSIMO_RISULTATI, "La ricerca restituisce al massimo MASSIMO_RISULTATI bug"
    assert risultati[0]["id"] == mio["id"], "Il limite toglie gli ultimi risultati, non i miei bug"


@pytest.mark.parametrize("percorso", ["/bug", "/bug/cerca?q=venv"])
def test_le_query_non_aumentano_con_i_bug(client, sql, conta_query, percorso):
    crea(client)
    bug_di_un_altro(sql, traceback_modulo("requests"), pubblico=True)
    con_pochi_bug = conta_query(lambda: client.get(percorso))
    for _ in range(5):
        crea(client)
        bug_di_un_altro(sql, traceback_modulo("requests"), pubblico=True)
    assert conta_query(lambda: client.get(percorso)) == con_pochi_bug, \
        "Tecnologie, ripetizioni e autori si leggono in blocco, non un bug alla volta"
