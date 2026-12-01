import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.sicurezza import crea_token

IO = 1
ALTRO = 2

ERRORE_NUMPY = "ModuleNotFoundError: No module named 'numpy'"


@pytest.fixture
def client_altro():
    return TestClient(app, headers={"Authorization": f"Bearer {crea_token(ALTRO)}"})


def bug_nel_database(sql, utente_id=IO, titolo="Un bug", tipo_errore="TypeError", pubblico=False) -> int:
    return sql(
        "INSERT INTO bug (utente_id, titolo, errore, causa, soluzione, errore_normalizzato, tipo_errore, pubblico) "
        "VALUES (%s, %s, 'un errore', 'una causa', 'una soluzione', 'un errore', %s, %s) RETURNING id",
        (utente_id, titolo, tipo_errore, pubblico),
    )[0]["id"]


def apri(sql, bug_id, utente_id, volte=1):
    for _ in range(volte):
        sql("INSERT INTO ripetizione (bug_id, utente_id) VALUES (%s, %s)", (bug_id, utente_id))


@pytest.mark.parametrize("percorso", ["/statistiche/ripetuti", "/statistiche/tipi"])
def test_statistiche_senza_login_rispondono_401(anonimo, percorso):
    assert anonimo.get(percorso).status_code == 401, "Senza token le statistiche non si vedono"


@pytest.mark.parametrize("percorso", ["/statistiche/ripetuti", "/statistiche/tipi"])
def test_statistiche_senza_ripetizioni_sono_vuote(client, percorso):
    risposta = client.get(percorso)
    assert risposta.status_code == 200
    assert risposta.json() == [], "Senza bug né aperture le statistiche sono una lista vuota"


def test_ripetuti_esclude_i_bug_con_una_sola_ripetizione(client, sql):
    bug_id = bug_nel_database(sql)
    apri(sql, bug_id, IO)
    assert client.get("/statistiche/ripetuti").json() == [], (
        "Una sola ripetizione è la creazione: il bug non è ancora ripetuto (HAVING > 1)"
    )


def test_ripetuti_ordinati_per_numero_di_ripetizioni(client, sql):
    due = bug_nel_database(sql, titolo="Due volte", tipo_errore=None)
    tre = bug_nel_database(sql, titolo="Tre volte", tipo_errore="KeyError")
    apri(sql, due, IO, volte=2)
    apri(sql, tre, IO, volte=3)
    assert client.get("/statistiche/ripetuti").json() == [
        {"id": tre, "titolo": "Tre volte", "tipo_errore": "KeyError", "ripetizioni": 3},
        {"id": due, "titolo": "Due volte", "tipo_errore": None, "ripetizioni": 2},
    ], "Prima il bug con più ripetizioni"


def test_ripetuti_ignora_le_aperture_degli_altri(client, sql):
    solo_altri = bug_nel_database(sql, titolo="Aperto dagli altri", pubblico=True)
    apri(sql, solo_altri, IO)
    apri(sql, solo_altri, ALTRO, volte=3)
    anche_miei = bug_nel_database(sql, titolo="Aperto anche da me", pubblico=True)
    apri(sql, anche_miei, IO, volte=2)
    apri(sql, anche_miei, ALTRO, volte=5)

    ripetuti = client.get("/statistiche/ripetuti").json()
    assert [bug["id"] for bug in ripetuti] == [anche_miei], (
        "Le aperture degli altri sui miei bug pubblici non contano: filtro su ripetizione.utente_id"
    )
    assert ripetuti[0]["ripetizioni"] == 2, "Si contano solo le mie aperture, non le 5 dell'altro"


def test_ripetuti_non_mostra_i_bug_degli_altri(client, sql):
    bug_id = bug_nel_database(sql, utente_id=ALTRO, pubblico=True)
    apri(sql, bug_id, IO, volte=3)
    assert client.get("/statistiche/ripetuti").json() == [], (
        "Gli errori ripetuti sono solo i miei bug, anche se ho aperto più volte un pubblico di un altro"
    )


def test_ripetuti_corrispondono_alle_ripetizioni_salvate(client, sql):
    bug_id = client.post("/bug", json={
        "errore": ERRORE_NUMPY,
        "causa": "Il venv non era attivo",
        "soluzione": "source .venv/bin/activate",
        "tecnologie": ["python"],
    }).json()["id"]
    client.post(f"/bug/{bug_id}/ripetizioni")
    client.post(f"/bug/{bug_id}/ripetizioni")

    salvate = sql("SELECT count(*) AS n FROM ripetizione WHERE bug_id = %s AND utente_id = %s", (bug_id, IO))[0]["n"]
    ripetuti = client.get("/statistiche/ripetuti").json()
    assert salvate == 3, "La creazione più due aperture fanno tre ripetizioni"
    assert ripetuti == [
        {"id": bug_id, "titolo": ERRORE_NUMPY, "tipo_errore": "ModuleNotFoundError", "ripetizioni": salvate},
    ], "Il numero coincide con le ripetizioni salvate nel database"


def test_tipi_raggruppa_per_tipo_errore(client, sql):
    apri(sql, bug_nel_database(sql, tipo_errore="TypeError"), IO, volte=2)
    apri(sql, bug_nel_database(sql, tipo_errore="TypeError"), IO, volte=1)
    apri(sql, bug_nel_database(sql, tipo_errore="KeyError"), IO, volte=4)
    assert client.get("/statistiche/tipi").json() == [
        {"tipo_errore": "KeyError", "ripetizioni": 4},
        {"tipo_errore": "TypeError", "ripetizioni": 3},
    ], "Le ripetizioni di bug diversi con lo stesso tipo si sommano, dal tipo più contato"


def test_tipi_contano_i_bug_pubblici_degli_altri_che_ho_aperto(client, sql):
    apri(sql, bug_nel_database(sql, tipo_errore="KeyError"), IO)
    apri(sql, bug_nel_database(sql, utente_id=ALTRO, tipo_errore="KeyError", pubblico=True), IO, volte=2)
    assert client.get("/statistiche/tipi").json() == [
        {"tipo_errore": "KeyError", "ripetizioni": 3},
    ], "Anche le mie aperture sui bug pubblici degli altri contano nei tipi"


def test_tipi_ignora_le_aperture_degli_altri(client, sql):
    mio = bug_nel_database(sql, tipo_errore="KeyError", pubblico=True)
    apri(sql, mio, IO)
    apri(sql, mio, ALTRO, volte=3)
    apri(sql, bug_nel_database(sql, utente_id=ALTRO, tipo_errore="TypeError"), ALTRO, volte=2)
    assert client.get("/statistiche/tipi").json() == [
        {"tipo_errore": "KeyError", "ripetizioni": 1},
    ], "Le aperture degli altri, anche sui miei bug pubblici, non contano nei miei tipi"


def test_tipi_mette_i_bug_senza_tipo_in_un_gruppo_null(client, sql):
    apri(sql, bug_nel_database(sql, tipo_errore=None), IO, volte=2)
    apri(sql, bug_nel_database(sql, tipo_errore=None), IO, volte=1)
    apri(sql, bug_nel_database(sql, tipo_errore="TypeError"), IO, volte=3)
    assert client.get("/statistiche/tipi").json() == [
        {"tipo_errore": "TypeError", "ripetizioni": 3},
        {"tipo_errore": None, "ripetizioni": 3},
    ], "I bug senza tipo formano un solo gruppo null, che a parità va in fondo (nulls_last)"


def test_tipi_contano_la_creazione_del_bug(client):
    client.post("/bug", json={
        "errore": ERRORE_NUMPY,
        "causa": "Il venv non era attivo",
        "soluzione": "source .venv/bin/activate",
        "tecnologie": ["python"],
    })
    assert client.get("/statistiche/tipi").json() == [
        {"tipo_errore": "ModuleNotFoundError", "ripetizioni": 1},
    ], "La creazione è la prima ripetizione e conta tra i tipi di errore"


def test_due_utenti_sullo_stesso_bug_pubblico_vedono_solo_le_loro_aperture(client, client_altro, sql):
    bug_id = bug_nel_database(sql, titolo="Pubblico mio", tipo_errore="KeyError", pubblico=True)
    apri(sql, bug_id, IO, volte=2)
    apri(sql, bug_id, ALTRO, volte=4)

    assert client.get("/statistiche/ripetuti").json() == [
        {"id": bug_id, "titolo": "Pubblico mio", "tipo_errore": "KeyError", "ripetizioni": 2},
    ], "Per l'autore contano solo le sue 2 aperture"
    assert client.get("/statistiche/tipi").json() == [{"tipo_errore": "KeyError", "ripetizioni": 2}]

    assert client_altro.get("/statistiche/ripetuti").json() == [], (
        "Il bug non è dell'altro: non compare tra i suoi errori ripetuti"
    )
    assert client_altro.get("/statistiche/tipi").json() == [{"tipo_errore": "KeyError", "ripetizioni": 4}], (
        "Le 4 aperture dell'altro contano nei suoi tipi"
    )
