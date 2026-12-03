import pytest
from sqlalchemy.orm import Session

from app.database import engine
from bug_di_prova import ALTRI_UTENTI, BUG_DEMO
from dati_di_prova import carica, togli, trova_account

BUG_VERO = {"titolo": "Bug vero", "errore": "KeyError: 'x'", "causa": "c", "soluzione": "s", "tecnologie": ["python"]}


def esegui(azione):
    with Session(engine) as db:
        azione(db, trova_account(db, "io@dejabug.test"))
        db.commit()


def test_carica_riempie_i_miei_bug_e_le_statistiche(client):
    esegui(carica)
    assert len(client.get("/bug").json()) == len(BUG_DEMO)
    assert client.get("/statistiche/ripetuti").json()[0]["ripetizioni"] == 7
    assert len(client.get("/statistiche/tipi").json()) > 5


def test_la_ricerca_trova_anche_i_bug_degli_altri_utenti(client):
    esegui(carica)
    trovati = client.get("/bug/cerca", params={"q": "ModuleNotFoundError: No module named 'pandas'"}).json()
    assert [bug["mio"] for bug in trovati] == [True, False]


def test_caricare_due_volte_non_crea_doppioni(client, sql):
    esegui(carica)
    esegui(carica)
    assert len(client.get("/bug").json()) == len(BUG_DEMO)
    assert sql("SELECT count(*) FROM utente")[0]["count"] == 2 + len(ALTRI_UTENTI)


def test_togli_lascia_i_bug_veri_e_gli_altri_account(client, sql):
    client.post("/bug", json=BUG_VERO)
    esegui(carica)
    esegui(togli)
    assert [bug["titolo"] for bug in client.get("/bug").json()] == ["Bug vero"]
    assert sql("SELECT count(*) FROM utente")[0]["count"] == 2


def test_un_email_non_registrata_ferma_tutto():
    with Session(engine) as db, pytest.raises(SystemExit):
        trova_account(db, "nessuno@dejabug.test")
