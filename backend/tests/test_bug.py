from datetime import datetime

import pytest

IO = 1
ALTRO = 2

ERRORE_NUMPY = (
    "Traceback (most recent call last):\n"
    '  File "/home/io/progetto/main.py", line 3, in <module>\n'
    "    import numpy\n"
    "ModuleNotFoundError: No module named 'numpy'"
)

NUOVO = {
    "errore": ERRORE_NUMPY,
    "causa": "Il venv non era attivo",
    "soluzione": "source .venv/bin/activate",
    "tecnologie": ["Python", "pip"],
}


def crea(client, **campi):
    risposta = client.post("/bug", json={**NUOVO, **campi})
    assert risposta.status_code == 201, "POST /bug risponde 201 (Created): status_code=201 nella rotta"
    return risposta.json()


def bug_nel_database(sql, utente_id=IO, titolo="Manca numpy", errore=ERRORE_NUMPY,
                     tecnologie=("python",), ripetizioni=1, pubblico=False) -> int:
    bug_id = sql(
        "INSERT INTO bug (utente_id, titolo, errore, causa, soluzione, errore_normalizzato, pubblico) "
        "VALUES (%s, %s, %s, 'una causa', 'una soluzione', lower(%s), %s) RETURNING id",
        (utente_id, titolo, errore, errore, pubblico),
    )[0]["id"]
    for nome in tecnologie:
        tecnologia_id = sql(
            "INSERT INTO tecnologia (nome) VALUES (%s) "
            "ON CONFLICT (nome) DO UPDATE SET nome = EXCLUDED.nome RETURNING id",
            (nome,),
        )[0]["id"]
        sql("INSERT INTO bug_tecnologia (bug_id, tecnologia_id) VALUES (%s, %s)", (bug_id, tecnologia_id))
    for _ in range(ripetizioni):
        apri(sql, bug_id, utente_id)
    return bug_id


def apri(sql, bug_id, utente_id):
    sql("INSERT INTO ripetizione (bug_id, utente_id) VALUES (%s, %s)", (bug_id, utente_id))


def test_crea_bug(client, sql):
    risposta = client.post("/bug", json=NUOVO)
    assert risposta.status_code == 201, "POST /bug risponde 201 (Created): status_code=201 nella rotta"
    bug = risposta.json()
    assert isinstance(bug.get("id"), int), "La risposta contiene l'id del bug"
    assert bug["errore"] == ERRORE_NUMPY, "L'errore si salva così com'è"
    assert bug["causa"] == NUOVO["causa"]
    assert bug["soluzione"] == NUOVO["soluzione"]
    assert sorted(bug["tecnologie"]) == ["pip", "python"], "tecnologie è una lista di nomi, in minuscolo"
    assert bug["ripetizioni"] == 1, "Un bug appena creato ha già una ripetizione: la prima volta"
    assert bug["tipo_errore"] == "ModuleNotFoundError", "tipo_errore si ricava dall'ultima riga"
    assert bug["pubblico"] is False, "Un bug è privato di default"
    assert bug["mio"] is True, "Il bug appena creato è mio"
    assert bug["autore"] == "Io", "autore è il nome di chi l'ha scritto"
    assert bug.get("creato_il"), "La risposta contiene la data di creazione"
    assert bug.get("modificato_il") == bug["creato_il"], \
        "Un bug appena creato ha la data di modifica uguale a quella di creazione"

    righe = sql("SELECT utente_id FROM bug WHERE id = %s", (bug["id"],))
    assert righe, "Il bug non è nel database: manca db.commit()?"
    assert righe[0]["utente_id"] == IO, "Il bug è dell'utente corrente (utente_corrente)"


def test_crea_bug_pubblico(client, sql):
    bug = crea(client, pubblico=True)
    assert bug["pubblico"] is True, "Se l'utente lo chiede, il bug è pubblico"
    riga = sql("SELECT pubblico FROM bug WHERE id = %s", (bug["id"],))[0]
    assert riga["pubblico"] is True, "pubblico si salva nel database"


def test_crea_bug_senza_tipo_errore(client, sql):
    bug = crea(client, errore="zsh: command not found: python")
    assert bug["tipo_errore"] is None, "Se non c'è un tipo riconoscibile, tipo_errore è null"
    riga = sql("SELECT tipo_errore FROM bug WHERE id = %s", (bug["id"],))[0]
    assert riga["tipo_errore"] is None, "Nel database tipo_errore è NULL, non una stringa vuota"


def test_crea_bug_non_sceglie_autore_ne_tipo(client, sql):
    bug = crea(client, autore="Qualcun altro", tipo_errore="Finto", mio=False)
    assert bug["autore"] == "Io", "autore lo decide il server, non chi manda i dati"
    assert bug["tipo_errore"] == "ModuleNotFoundError", "tipo_errore lo calcola il server"
    assert bug["mio"] is True, "mio lo calcola il server"


def test_crea_bug_titolo_dall_ultima_riga(client):
    bug = crea(client)
    assert bug["titolo"] == "ModuleNotFoundError: No module named 'numpy'", \
        "Senza titolo, il titolo è l'ultima riga dell'errore"


def test_crea_bug_titolo_ignora_le_righe_vuote_in_fondo(client):
    bug = crea(client, errore=ERRORE_NUMPY + "\n\n  \n")
    assert bug["titolo"] == "ModuleNotFoundError: No module named 'numpy'", \
        "L'ultima riga è l'ultima che non è vuota (e senza spazi ai lati)"


def test_crea_bug_titolo_di_soli_spazi(client):
    bug = crea(client, titolo="   ")
    assert bug["titolo"] == "ModuleNotFoundError: No module named 'numpy'", \
        "Un titolo fatto solo di spazi vale come nessun titolo"


def test_crea_bug_titolo_scelto(client):
    bug = crea(client, titolo="Manca numpy")
    assert bug["titolo"] == "Manca numpy", "Se l'utente scrive il titolo, resta il suo"


def test_crea_bug_titolo_automatico_tagliato_a_80(client):
    riga = "E" * 100
    bug = crea(client, errore=riga)
    assert bug["titolo"] == riga[:80], "Il titolo automatico si taglia a 80 caratteri"


def test_crea_bug_titolo_troppo_lungo(client):
    risposta = client.post("/bug", json={**NUOVO, "titolo": "T" * 81})
    assert risposta.status_code == 422, "Un titolo scritto dall'utente ha al massimo 80 caratteri"


@pytest.mark.parametrize("campo", ["errore", "causa", "soluzione"])
def test_crea_bug_campo_obbligatorio_mancante(client, campo):
    senza = {k: v for k, v in NUOVO.items() if k != campo}
    assert client.post("/bug", json=senza).status_code == 422, f"{campo} è obbligatorio"


@pytest.mark.parametrize("campo", ["errore", "causa", "soluzione"])
def test_crea_bug_campo_obbligatorio_di_soli_spazi(client, campo):
    risposta = client.post("/bug", json={**NUOVO, campo: "   "})
    assert risposta.status_code == 422, f"{campo} fatto solo di spazi vale come vuoto: 422"


@pytest.mark.parametrize("campo", ["errore", "causa", "soluzione"])
@pytest.mark.parametrize("valore", ["\x1c", "\x1c\x1d\x1e\x1f", " \n \n "])
def test_crea_bug_campo_senza_righe_di_testo(client, campo, valore):
    risposta = client.post("/bug", json={**NUOVO, campo: valore})
    assert risposta.status_code == 422, \
        f"{campo} fatto solo di caratteri invisibili o righe vuote vale come vuoto: 422, non 500"


@pytest.mark.parametrize("tecnologie", [None, [], ["   "]])
def test_crea_bug_senza_tecnologie(client, tecnologie):
    corpo = {k: v for k, v in NUOVO.items() if k != "tecnologie"}
    if tecnologie is not None:
        corpo["tecnologie"] = tecnologie
    assert client.post("/bug", json=corpo).status_code == 422, \
        "Serve almeno una tecnologia, e una tecnologia non può essere vuota"


MASSIMI = [("errore", 20_000), ("causa", 10_000), ("soluzione", 10_000)]


@pytest.mark.parametrize("campo, massimo", MASSIMI)
def test_crea_bug_campo_troppo_lungo(client, campo, massimo):
    risposta = client.post("/bug", json={**NUOVO, campo: "x" * (massimo + 1)})
    assert risposta.status_code == 422, f"{campo} ha al massimo {massimo} caratteri: oltre, 422"


@pytest.mark.parametrize("campo, massimo", MASSIMI)
def test_crea_bug_campo_lungo_proprio_il_massimo(client, campo, massimo):
    bug = crea(client, **{campo: "x" * massimo})
    assert len(bug[campo]) == massimo, f"{campo} di {massimo} caratteri esatti si salva"


def test_crea_bug_tecnologia_troppo_lunga(client):
    assert client.post("/bug", json={**NUOVO, "tecnologie": ["t" * 31]}).status_code == 422, \
        "Una tecnologia ha al massimo 30 caratteri"
    assert crea(client, tecnologie=["t" * 30])["tecnologie"] == ["t" * 30], \
        "Una tecnologia di 30 caratteri esatti si salva"


def test_crea_bug_troppe_tecnologie(client):
    undici = [f"tecnologia{numero}" for numero in range(11)]
    assert client.post("/bug", json={**NUOVO, "tecnologie": undici}).status_code == 422, \
        "Un bug ha al massimo 10 tecnologie"
    assert len(crea(client, tecnologie=undici[:10])["tecnologie"]) == 10, \
        "Un bug con 10 tecnologie esatte si salva"


def test_crea_bug_tecnologie_minuscole_e_condivise(client, sql):
    crea(client, tecnologie=["Git"])
    bug = crea(client, tecnologie=["git", " GIT "])
    assert bug["tecnologie"] == ["git"], "Git, git e GIT sono la stessa tecnologia, una volta sola"
    righe = sql("SELECT nome FROM tecnologia")
    assert [r["nome"] for r in righe] == ["git"], \
        "Una tecnologia che esiste già si riusa: nella tabella tecnologia c'è una riga sola"


def test_crea_bug_errore_normalizzato(client, sql):
    bug = crea(client, errore=ERRORE_NUMPY + "\n")
    riga = sql("SELECT errore_normalizzato FROM bug WHERE id = %s", (bug["id"],))[0]
    assert riga["errore_normalizzato"] == "modulenotfounderror: no module named 'numpy'", \
        "errore_normalizzato è l'ultima riga non vuota dell'errore, in minuscolo"


def test_crea_bug_prima_ripetizione_a_nome_dell_autore(client, sql):
    bug = crea(client)
    righe = sql("SELECT utente_id FROM ripetizione WHERE bug_id = %s", (bug["id"],))
    assert len(righe) == 1, "Creando il bug si crea anche la sua prima ripetizione"
    assert righe[0]["utente_id"] == IO, "La prima ripetizione è a nome dell'autore"


def test_get_bug_solo_i_miei(client, sql):
    primo = bug_nel_database(sql, titolo="Primo")
    bug_nel_database(sql, utente_id=ALTRO, titolo="Di un altro")
    bug_nel_database(sql, utente_id=ALTRO, titolo="Pubblico di un altro", pubblico=True)
    secondo = bug_nel_database(sql, titolo="Secondo")
    risposta = client.get("/bug")
    assert risposta.status_code == 200, "Manca la rotta GET /bug"
    bugs = risposta.json()
    assert [b["titolo"] for b in bugs] == ["Secondo", "Primo"], \
        "GET /bug dà solo i bug dell'utente corrente, dal più recente: i pubblici degli altri stanno nella ricerca"
    assert [b["id"] for b in bugs] == [secondo, primo]


def test_get_bug_lista_vuota(client):
    risposta = client.get("/bug")
    assert risposta.status_code == 200, "Manca la rotta GET /bug"
    assert risposta.json() == [], "Senza bug, GET /bug dà una lista vuota"


def test_get_un_bug(client, sql):
    bug_id = bug_nel_database(sql, tecnologie=("python", "pip"), ripetizioni=3)
    risposta = client.get(f"/bug/{bug_id}")
    assert risposta.status_code == 200, "Manca la rotta GET /bug/{bug_id}"
    bug = risposta.json()
    assert bug["id"] == bug_id
    assert bug["titolo"] == "Manca numpy"
    assert bug["errore"] == ERRORE_NUMPY
    assert bug["causa"] == "una causa"
    assert bug["soluzione"] == "una soluzione"
    assert sorted(bug["tecnologie"]) == ["pip", "python"]
    assert bug["ripetizioni"] == 3, "ripetizioni è il numero di volte che l'ho aperto io"
    assert bug["mio"] is True
    assert bug["autore"] == "Io"


def test_get_bug_che_non_esiste(client):
    assert client.get("/bug/999").status_code == 404, "Un bug che non esiste: 404"


def test_get_bug_privato_di_un_altro(client, sql):
    bug_id = bug_nel_database(sql, utente_id=ALTRO)
    assert client.get(f"/bug/{bug_id}").status_code == 404, \
        "Il bug privato di un altro utente non si vede: 404, come se non esistesse"


def test_get_bug_pubblico_di_un_altro(client, sql):
    bug_id = bug_nel_database(sql, utente_id=ALTRO, pubblico=True, ripetizioni=2)
    risposta = client.get(f"/bug/{bug_id}")
    assert risposta.status_code == 200, "Il bug pubblico di un altro utente si può leggere"
    bug = risposta.json()
    assert bug["pubblico"] is True
    assert bug["mio"] is False, "Il bug pubblico di un altro non è mio"
    assert bug["autore"] == "Altro", "Del bug di un altro si vede il nome dell'autore"
    assert "email" not in bug, "Degli altri utenti non si mostra mai l'email"
    assert bug["ripetizioni"] == 0, "Le aperture dell'autore non sono mie: io non l'ho ancora aperto"


def test_ripetizioni_conta_solo_le_mie_aperture(client, sql):
    bug_id = bug_nel_database(sql, pubblico=True, ripetizioni=2)
    apri(sql, bug_id, ALTRO)
    apri(sql, bug_id, ALTRO)
    apri(sql, bug_id, ALTRO)
    bug = client.get(f"/bug/{bug_id}").json()
    assert bug["ripetizioni"] == 2, \
        "Le aperture degli altri sul mio bug pubblico non contano nelle mie ripetizioni"


MODIFICA = {
    "titolo": "Manca requests",
    "errore": "ModuleNotFoundError: No module named 'requests'",
    "causa": "Non l'avevo installato",
    "soluzione": "pip install requests",
    "tecnologie": ["Pip"],
}


def test_modifica_bug(client, sql):
    bug_id = bug_nel_database(sql, tecnologie=("python",), ripetizioni=2)
    risposta = client.put(f"/bug/{bug_id}", json={**MODIFICA, "pubblico": True})
    assert risposta.status_code == 200, "Manca la rotta PUT /bug/{bug_id}"
    bug = risposta.json()
    assert bug["id"] == bug_id
    assert bug["titolo"] == "Manca requests"
    assert bug["errore"] == MODIFICA["errore"]
    assert bug["causa"] == MODIFICA["causa"]
    assert bug["soluzione"] == MODIFICA["soluzione"]
    assert bug["tecnologie"] == ["pip"], "Le tecnologie si sostituiscono: quelle vecchie spariscono"
    assert bug["ripetizioni"] == 2, "Modificare un bug non tocca le ripetizioni"
    assert bug["pubblico"] is True, "Con la modifica il bug può diventare pubblico"
    assert datetime.fromisoformat(bug["modificato_il"]) > datetime.fromisoformat(bug["creato_il"]), \
        "La risposta della modifica contiene la nuova data di modifica"

    riga = sql("SELECT * FROM bug WHERE id = %s", (bug_id,))[0]
    assert riga["errore"] == MODIFICA["errore"], "La modifica non è nel database: manca db.commit()?"
    assert riga["errore_normalizzato"] == "modulenotfounderror: no module named 'requests'", \
        "Se cambia l'errore, si ricalcola errore_normalizzato"
    assert riga["tipo_errore"] == "ModuleNotFoundError", "Se cambia l'errore, si ricalcola tipo_errore"
    assert riga["pubblico"] is True
    assert riga["modificato_il"] > riga["creato_il"], "modificato_il diventa l'ora della modifica"


def test_modifica_bug_senza_pubblico_torna_privato(client, sql):
    bug_id = bug_nel_database(sql, pubblico=True)
    bug = client.put(f"/bug/{bug_id}", json=MODIFICA).json()
    assert bug["pubblico"] is False, "PUT sostituisce tutto: senza pubblico il bug torna privato"


def test_modifica_bug_titolo_vuoto(client, sql):
    bug_id = bug_nel_database(sql)
    risposta = client.put(f"/bug/{bug_id}", json={**MODIFICA, "titolo": ""})
    assert risposta.status_code == 200, "Manca la rotta PUT /bug/{bug_id}"
    bug = risposta.json()
    assert bug["titolo"] == "ModuleNotFoundError: No module named 'requests'", \
        "Anche nella modifica, senza titolo si usa l'ultima riga dell'errore"


def test_modifica_bug_dati_non_validi(client, sql):
    bug_id = bug_nel_database(sql)
    risposta = client.put(f"/bug/{bug_id}", json={**MODIFICA, "tecnologie": []})
    assert risposta.status_code == 422, "La modifica ha le stesse regole della creazione"
    risposta = client.put(f"/bug/{bug_id}", json={**MODIFICA, "causa": " "})
    assert risposta.status_code == 422, "La modifica ha le stesse regole della creazione"


def test_modifica_bug_che_non_esiste(client):
    assert client.put("/bug/999", json=MODIFICA).status_code == 404, "Un bug che non esiste: 404"


def test_modifica_bug_privato_di_un_altro(client, sql):
    bug_id = bug_nel_database(sql, utente_id=ALTRO)
    assert client.put(f"/bug/{bug_id}", json=MODIFICA).status_code == 404, \
        "Il bug privato di un altro utente non si modifica: 404, come se non esistesse"
    riga = sql("SELECT titolo FROM bug WHERE id = %s", (bug_id,))[0]
    assert riga["titolo"] == "Manca numpy", "Il bug dell'altro utente è rimasto com'era"


def test_modifica_bug_pubblico_di_un_altro(client, sql):
    bug_id = bug_nel_database(sql, utente_id=ALTRO, pubblico=True)
    assert client.put(f"/bug/{bug_id}", json=MODIFICA).status_code == 403, \
        "Il bug pubblico di un altro si legge ma non si modifica: 403"
    riga = sql("SELECT titolo FROM bug WHERE id = %s", (bug_id,))[0]
    assert riga["titolo"] == "Manca numpy", "Il bug dell'altro utente è rimasto com'era"


def test_cancella_bug(client, sql):
    bug_id = bug_nel_database(sql, tecnologie=("python",), ripetizioni=2)
    risposta = client.delete(f"/bug/{bug_id}")
    assert risposta.status_code == 204, "DELETE /bug/{bug_id} risponde 204 (No Content)"
    assert client.get(f"/bug/{bug_id}").status_code == 404, "Dopo la cancellazione il bug non c'è più"
    assert sql("SELECT * FROM bug WHERE id = %s", (bug_id,)) == [], \
        "Il bug è ancora nel database: manca db.commit()?"
    assert sql("SELECT * FROM ripetizione") == [], "Con il bug se ne vanno le sue ripetizioni"
    assert sql("SELECT * FROM bug_tecnologia") == [], "Con il bug se ne vanno i suoi collegamenti"
    assert [r["nome"] for r in sql("SELECT nome FROM tecnologia")] == ["python"], \
        "La tecnologia resta: è condivisa tra tutti"


def test_cancella_bug_che_non_esiste(client):
    assert client.delete("/bug/999").status_code == 404, "Un bug che non esiste: 404"


def test_cancella_bug_privato_di_un_altro(client, sql):
    bug_id = bug_nel_database(sql, utente_id=ALTRO)
    assert client.delete(f"/bug/{bug_id}").status_code == 404, \
        "Il bug privato di un altro utente non si cancella: 404"
    assert sql("SELECT id FROM bug WHERE id = %s", (bug_id,)), "Il bug dell'altro utente è ancora lì"


def test_cancella_bug_pubblico_di_un_altro(client, sql):
    bug_id = bug_nel_database(sql, utente_id=ALTRO, pubblico=True)
    assert client.delete(f"/bug/{bug_id}").status_code == 403, \
        "Il bug pubblico di un altro si legge ma non si cancella: 403"
    assert sql("SELECT id FROM bug WHERE id = %s", (bug_id,)), "Il bug dell'altro utente è ancora lì"


def test_apri_bug_dalla_ricerca(client, sql):
    bug_id = bug_nel_database(sql)
    risposta = client.post(f"/bug/{bug_id}/ripetizioni")
    assert risposta.status_code == 201, "Manca la rotta POST /bug/{bug_id}/ripetizioni (risponde 201)"
    ripetizione = risposta.json()
    assert isinstance(ripetizione.get("id"), int), "La risposta contiene l'id della ripetizione"
    assert ripetizione.get("data"), "La risposta contiene la data della ripetizione"
    righe = sql("SELECT utente_id FROM ripetizione WHERE bug_id = %s", (bug_id,))
    assert len(righe) == 2, "Ora il bug ha due ripetizioni: manca db.commit()?"
    assert client.get(f"/bug/{bug_id}").json()["ripetizioni"] == 2


def test_apri_bug_pubblico_di_un_altro(client, sql):
    bug_id = bug_nel_database(sql, utente_id=ALTRO, pubblico=True)
    risposta = client.post(f"/bug/{bug_id}/ripetizioni")
    assert risposta.status_code == 201, "Un bug pubblico di un altro si può aprire dalla ricerca"
    righe = sql("SELECT utente_id FROM ripetizione WHERE bug_id = %s ORDER BY id", (bug_id,))
    assert [r["utente_id"] for r in righe] == [ALTRO, IO], \
        "L'apertura è mia, non dell'autore: l'autore ha ancora solo la sua prima ripetizione"
    assert client.get(f"/bug/{bug_id}").json()["ripetizioni"] == 1, "Per me il bug ha una ripetizione"


def test_apri_bug_che_non_esiste(client):
    assert client.post("/bug/999/ripetizioni").status_code == 404, "Un bug che non esiste: 404"


def test_apri_bug_privato_di_un_altro(client, sql):
    bug_id = bug_nel_database(sql, utente_id=ALTRO)
    assert client.post(f"/bug/{bug_id}/ripetizioni").status_code == 404, \
        "Il bug privato di un altro non si apre: 404"
    assert len(sql("SELECT * FROM ripetizione WHERE bug_id = %s", (bug_id,))) == 1, \
        "Il bug dell'altro utente ha ancora una ripetizione sola"
