IO = 1
ALTRO = 2


def bug_con_tecnologie(sql, utente_id, *nomi):
    bug_id = sql(
        "INSERT INTO bug (utente_id, titolo, errore, causa, soluzione, errore_normalizzato) "
        "VALUES (%s, 't', 'e', 'c', 's', 'e') RETURNING id",
        (utente_id,),
    )[0]["id"]
    for nome in nomi:
        tecnologia_id = sql(
            "INSERT INTO tecnologia (nome) VALUES (%s) "
            "ON CONFLICT (nome) DO UPDATE SET nome = EXCLUDED.nome RETURNING id",
            (nome,),
        )[0]["id"]
        sql("INSERT INTO bug_tecnologia (bug_id, tecnologia_id) VALUES (%s, %s)", (bug_id, tecnologia_id))


def test_get_tecnologie_solo_le_mie(client, sql):
    bug_con_tecnologie(sql, IO, "python", "git")
    bug_con_tecnologie(sql, IO, "python", "pytest")
    bug_con_tecnologie(sql, ALTRO, "java")
    risposta = client.get("/tecnologie")
    assert risposta.status_code == 200, "Manca la rotta GET /tecnologie"
    assert risposta.json() == ["git", "pytest", "python"], \
        "Solo le tecnologie dei miei bug, una volta sola, in ordine alfabetico"


def test_get_tecnologie_lista_vuota(client, sql):
    bug_con_tecnologie(sql, ALTRO, "java")
    risposta = client.get("/tecnologie")
    assert risposta.status_code == 200, "Manca la rotta GET /tecnologie"
    assert risposta.json() == [], "Senza bug miei, nessuna tecnologia"


def test_get_tecnologie_con_inizio(client, sql):
    bug_con_tecnologie(sql, IO, "python", "pytest", "git", "pip")
    bug_con_tecnologie(sql, ALTRO, "pyspark")
    risposta = client.get("/tecnologie", params={"inizio": "py"})
    assert risposta.json() == ["pytest", "python"], \
        "?inizio=py dà le mie tecnologie che iniziano con py"


def test_get_tecnologie_con_inizio_maiuscolo(client, sql):
    bug_con_tecnologie(sql, IO, "python", "git")
    risposta = client.get("/tecnologie", params={"inizio": "PY"})
    assert risposta.json() == ["python"], "?inizio=PY vale come ?inizio=py"


def test_get_tecnologie_con_inizio_troppo_lungo(client):
    risposta = client.get("/tecnologie", params={"inizio": "t" * 31})
    assert risposta.status_code == 422, "inizio ha al massimo 30 caratteri, come una tecnologia: oltre, 422"
    assert client.get("/tecnologie", params={"inizio": "t" * 30}).json() == [], \
        "inizio di 30 caratteri esatti funziona"
