import os
from pathlib import Path

NOME_DB_TEST = os.environ.get("DEJABUG_DB_TEST", "dejabug_test")
os.environ["DATABASE_URL"] = f"postgresql+psycopg:///{NOME_DB_TEST}"
os.environ["CHIAVE_SEGRETA_JWT"] = "chiave-usata-solo-nei-test-mai-in-produzione"

import psycopg
import pytest
from fastapi.testclient import TestClient
from psycopg.rows import dict_row
from sqlalchemy import event

from app.database import engine
from app.main import app
from app.sicurezza import crea_token, hash_password

SCHEMA = (Path(__file__).parent.parent / "schema.sql").read_text()
PASSWORD_DEI_TEST = "password-dei-test"
HASH_DEI_TEST = hash_password(PASSWORD_DEI_TEST)


@pytest.fixture(autouse=True)
def database_come_nuovo():
    with psycopg.connect(dbname=NOME_DB_TEST) as conn:
        conn.execute("DROP SCHEMA public CASCADE")
        conn.execute("CREATE SCHEMA public")
        conn.execute(SCHEMA)
        conn.execute(
            "INSERT INTO utente (email, nome, password_hash) VALUES "
            "('io@dejabug.test', 'Io', %(hash)s), ('altro@dejabug.test', 'Altro', %(hash)s)",
            {"hash": HASH_DEI_TEST},
        )


@pytest.fixture
def client():
    return TestClient(app, headers={"Authorization": f"Bearer {crea_token(1)}"})


@pytest.fixture
def anonimo():
    return TestClient(app)


@pytest.fixture
def password():
    return PASSWORD_DEI_TEST


@pytest.fixture
def sql():
    def esegui(query, valori=None):
        with psycopg.connect(dbname=NOME_DB_TEST, row_factory=dict_row) as conn:
            cur = conn.execute(query, valori)
            return cur.fetchall() if cur.description else []

    return esegui


@pytest.fixture
def conta_query():
    query = []

    def registra(conn, cursor, statement, parameters, context, executemany):
        query.append(statement)

    def conta(azione):
        query.clear()
        azione()
        return len(query)

    event.listen(engine, "before_cursor_execute", registra)
    yield conta
    event.remove(engine, "before_cursor_execute", registra)
