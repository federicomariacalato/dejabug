from datetime import datetime, timedelta, timezone

import jwt
import pytest

from app.database import impostazioni

IO = 1
ALTRO = 2

NUOVO = {"email": "Fede@Esempio.IT", "nome": "Fede", "password": "una-password-lunga"}


def registra(anonimo, **campi):
    risposta = anonimo.post("/utenti", json={**NUOVO, **campi})
    assert risposta.status_code == 201, "POST /utenti risponde 201 (Created)"
    return risposta.json()


def login(anonimo, email, password):
    return anonimo.post("/login", json={"email": email, "password": password})


def con_token(token):
    return {"Authorization": f"Bearer {token}"}


def bug_nel_database(sql, utente_id, pubblico=False):
    bug_id = sql(
        "INSERT INTO bug (utente_id, titolo, errore, causa, soluzione, errore_normalizzato, pubblico) "
        "VALUES (%s, 't', 'e', 'c', 's', 'e', %s) RETURNING id",
        (utente_id, pubblico),
    )[0]["id"]
    tecnologia_id = sql(
        "INSERT INTO tecnologia (nome) VALUES ('python') "
        "ON CONFLICT (nome) DO UPDATE SET nome = EXCLUDED.nome RETURNING id"
    )[0]["id"]
    sql("INSERT INTO bug_tecnologia (bug_id, tecnologia_id) VALUES (%s, %s)", (bug_id, tecnologia_id))
    apri(sql, bug_id, utente_id)
    return bug_id


def apri(sql, bug_id, utente_id):
    sql("INSERT INTO ripetizione (bug_id, utente_id) VALUES (%s, %s)", (bug_id, utente_id))


def test_registra_utente(anonimo, sql):
    utente = registra(anonimo)
    assert isinstance(utente.get("id"), int), "La risposta contiene l'id del nuovo utente"
    assert utente["email"] == "fede@esempio.it", "L'email si salva tutta in minuscolo"
    assert utente["nome"] == "Fede"
    assert utente.get("creato_il"), "La risposta contiene la data di registrazione"
    assert "password" not in utente and "password_hash" not in utente, \
        "La risposta non contiene mai la password, nemmeno come hash"

    riga = sql("SELECT email, password_hash FROM utente WHERE id = %s", (utente["id"],))[0]
    assert riga["email"] == "fede@esempio.it", "Nel database l'email è in minuscolo"
    assert riga["password_hash"] != NUOVO["password"], "La password non si salva mai in chiaro"
    assert riga["password_hash"].startswith("$argon2id$"), "Si salva l'hash argon2 della password"


def test_registra_email_gia_usata(anonimo):
    registra(anonimo)
    risposta = anonimo.post("/utenti", json={**NUOVO, "email": "fede@esempio.it", "nome": "Un altro"})
    assert risposta.status_code == 409, \
        "Un'email già registrata, anche scritta con altre maiuscole, risponde 409 (Conflict)"


@pytest.mark.parametrize(
    "campo, valore",
    [
        ("email", "non-una-email"),
        ("nome", "   "),
        ("password", "corta"),
        ("nome", "n" * 51),
        ("password", "p" * 129),
    ],
)
def test_registra_dati_non_validi(anonimo, campo, valore):
    risposta = anonimo.post("/utenti", json={**NUOVO, campo: valore})
    assert risposta.status_code == 422, \
        "Serve un'email valida, un nome da 1 a 50 caratteri e una password da 8 a 128 caratteri"


def test_registra_nome_e_password_lunghi_proprio_il_massimo(anonimo):
    utente = registra(anonimo, nome="n" * 50, password="p" * 128)
    assert utente["nome"] == "n" * 50, "Un nome di 50 caratteri esatti si salva"
    assert login(anonimo, "fede@esempio.it", "p" * 128).status_code == 200, \
        "Con una password di 128 caratteri esatti ci si registra e si fa login"


def test_login(anonimo):
    registra(anonimo)
    risposta = login(anonimo, "fede@esempio.it", NUOVO["password"])
    assert risposta.status_code == 200, "Con email e password giuste il login riesce"
    token = risposta.json()
    assert token.get("access_token"), "La risposta contiene il token"
    assert token.get("token_type") == "bearer", "Il token è di tipo bearer"
    io = anonimo.get("/utenti/io", headers=con_token(token["access_token"]))
    assert io.status_code == 200, "Con il token del login si entra"
    assert io.json()["email"] == "fede@esempio.it"


def test_login_email_senza_badare_alle_maiuscole(anonimo):
    registra(anonimo)
    assert login(anonimo, " FEDE@esempio.it ", NUOVO["password"]).status_code == 200, \
        "L'email del login vale anche con maiuscole e spazi ai lati"


def test_login_con_password_sbagliata(anonimo):
    registra(anonimo)
    risposta = login(anonimo, "fede@esempio.it", "password-sbagliata")
    assert risposta.status_code == 401, "Con una password sbagliata il login risponde 401"
    assert "access_token" not in risposta.json(), "Con una password sbagliata non si riceve il token"


def test_login_con_email_sconosciuta(anonimo):
    registra(anonimo)
    sconosciuta = login(anonimo, "nessuno@esempio.it", NUOVO["password"])
    password_sbagliata = login(anonimo, "fede@esempio.it", "password-sbagliata")
    assert sconosciuta.status_code == 401, "Con un'email che non esiste il login risponde 401"
    assert sconosciuta.json() == password_sbagliata.json(), \
        "Email sconosciuta e password sbagliata danno lo stesso messaggio: non si scopre chi è iscritto"


def test_login_senza_password(anonimo):
    risposta = anonimo.post("/login", json={"email": "fede@esempio.it"})
    assert risposta.status_code == 422, "Il login vuole un JSON con email e password"


def test_header_senza_bearer_risponde_401(client):
    token = client.headers["Authorization"].removeprefix("Bearer ")
    risposta = client.get("/bug", headers={"Authorization": token})
    assert risposta.status_code == 401, "Il token va mandato come 'Bearer <token>'"


def test_utenti_io(client):
    risposta = client.get("/utenti/io")
    assert risposta.status_code == 200, "Manca la rotta GET /utenti/io"
    io = risposta.json()
    assert io["id"] == IO, "GET /utenti/io dà l'utente del token"
    assert io["email"] == "io@dejabug.test", "Di me stesso vedo anche l'email"
    assert io["nome"] == "Io"
    assert "password_hash" not in io, "L'hash della password non esce mai"


@pytest.mark.parametrize(
    "metodo, percorso",
    [
        ("GET", "/utenti/io"),
        ("GET", "/bug"),
        ("POST", "/bug"),
        ("GET", "/bug/cerca?q=venv"),
        ("GET", "/bug/1"),
        ("GET", "/tecnologie"),
    ],
)
def test_senza_token_risponde_401(anonimo, metodo, percorso):
    risposta = anonimo.request(metodo, percorso)
    assert risposta.status_code == 401, "Senza login non si vede niente: 401"
    assert risposta.headers.get("www-authenticate") == "Bearer", \
        "Il 401 dice che serve un token Bearer"


def test_token_non_valido_risponde_401(anonimo):
    risposta = anonimo.get("/bug", headers=con_token("non-un-token"))
    assert risposta.status_code == 401, "Un token inventato risponde 401"


def test_token_scaduto_risponde_401(anonimo):
    scaduto = jwt.encode(
        {"sub": str(IO), "exp": datetime.now(timezone.utc) - timedelta(minutes=1)},
        impostazioni.chiave_segreta_jwt,
        algorithm="HS256",
    )
    assert anonimo.get("/bug", headers=con_token(scaduto)).status_code == 401, \
        "Un token scaduto risponde 401"


def test_token_firmato_con_un_altra_chiave_risponde_401(anonimo):
    falso = jwt.encode(
        {"sub": str(IO), "exp": datetime.now(timezone.utc) + timedelta(minutes=10)},
        "una-chiave-diversa-da-quella-del-server-123",
        algorithm="HS256",
    )
    assert anonimo.get("/bug", headers=con_token(falso)).status_code == 401, \
        "Un token non firmato con la chiave del server risponde 401"


def test_cancella_account(client, sql, password):
    mio = bug_nel_database(sql, IO, pubblico=True)
    apri(sql, mio, ALTRO)
    suo = bug_nel_database(sql, ALTRO, pubblico=True)
    apri(sql, suo, IO)

    risposta = client.request("DELETE", "/utenti/io", json={"password": password})
    assert risposta.status_code == 204, "DELETE /utenti/io risponde 204 (No Content)"

    assert sql("SELECT id FROM utente WHERE id = %s", (IO,)) == [], "L'utente non c'è più"
    assert [r["id"] for r in sql("SELECT id FROM bug")] == [suo], \
        "Con l'utente se ne vanno i suoi bug, anche quelli pubblici; i bug degli altri restano"
    assert [(r["bug_id"], r["utente_id"]) for r in sql("SELECT bug_id, utente_id FROM ripetizione")] == \
        [(suo, ALTRO)], \
        "Se ne vanno le ripetizioni dei suoi bug e quelle che ha aperto lui sui bug degli altri"
    assert [r["bug_id"] for r in sql("SELECT bug_id FROM bug_tecnologia")] == [suo], \
        "Se ne vanno i collegamenti dei suoi bug alle tecnologie"
    assert [r["nome"] for r in sql("SELECT nome FROM tecnologia")] == ["python"], \
        "Le tecnologie restano: sono condivise tra tutti"


def test_token_non_valido_dopo_la_cancellazione_dell_account(client, password):
    assert client.request("DELETE", "/utenti/io", json={"password": password}).status_code == 204
    assert client.get("/bug").status_code == 401, \
        "Dopo la cancellazione dell'account il vecchio token non funziona più"
    assert client.get("/utenti/io").status_code == 401


def test_cancella_account_con_password_sbagliata(client, sql):
    bug_id = bug_nel_database(sql, IO)
    risposta = client.request("DELETE", "/utenti/io", json={"password": "password-sbagliata"})
    assert risposta.status_code == 403, \
        "Con una password sbagliata l'account non si cancella: 403 (il token resta valido)"
    assert sql("SELECT id FROM utente WHERE id = %s", (IO,)), "L'utente è ancora lì"
    assert sql("SELECT id FROM bug WHERE id = %s", (bug_id,)), "I suoi bug sono ancora lì"
    assert client.get("/utenti/io").status_code == 200, "Il token funziona ancora"


def test_cancella_account_senza_password(client):
    risposta = client.request("DELETE", "/utenti/io")
    assert risposta.status_code == 422, "Per cancellare l'account bisogna reinserire la password"


def test_cancella_account_senza_token(anonimo, sql, password):
    risposta = anonimo.request("DELETE", "/utenti/io", json={"password": password})
    assert risposta.status_code == 401, "Senza token non si cancella nessun account"
    assert len(sql("SELECT id FROM utente")) == 2, "Gli utenti sono ancora tutti lì"
