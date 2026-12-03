import json
import os
import subprocess
import sys

import httpx
import pytest
from typer.testing import CliRunner

from dejabug import comandi, sessione

MIO = {
    "id": 7,
    "titolo": "ModuleNotFoundError: No module named 'requests'",
    "errore": "Traceback\nModuleNotFoundError: No module named 'requests'",
    "tipo_errore": "ModuleNotFoundError",
    "causa": "Il venv non era attivo",
    "soluzione": "source .venv/bin/activate",
    "tecnologie": ["python"],
    "pubblico": False,
    "mio": True,
    "autore": "Io",
    "ripetizioni": 3,
}
DI_ANNA = {**MIO, "id": 9, "titolo": "Il bug di Anna", "pubblico": True, "mio": False, "autore": "Anna"}


class BackendFinto:
    def __init__(self):
        self.richieste = []
        self.trovati = [MIO, DI_ANNA]
        self.stato = 200
        self.spento = False

    def rispondi(self, richiesta):
        if self.spento:
            raise httpx.ConnectError("spento")
        self.richieste.append(richiesta)
        if self.stato != 200:
            return httpx.Response(self.stato, json={"detail": "errore"})
        if richiesta.url.path == "/login":
            return httpx.Response(200, json={"access_token": "token-nuovo"})
        if richiesta.url.path == "/bug/cerca":
            return httpx.Response(200, json=self.trovati)
        return httpx.Response(201, json={"id": 1})

    def ripetizioni(self):
        return [r.url.path for r in self.richieste if r.method == "POST"]


@pytest.fixture(autouse=True)
def file_token(tmp_path, monkeypatch):
    percorso = tmp_path / "token"
    monkeypatch.setattr(sessione, "FILE_TOKEN", percorso)
    return percorso


@pytest.fixture(autouse=True)
def backend(monkeypatch):
    finto = BackendFinto()
    cliente = httpx.Client(transport=httpx.MockTransport(finto.rispondi))
    monkeypatch.setattr(httpx, "request", cliente.request)
    return finto


@pytest.fixture
def con_login():
    sessione.salva_token("token-salvato")


@pytest.fixture
def messaggio_errore(monkeypatch, capsys):
    def esegui(*parole):
        monkeypatch.setattr(sys, "argv", ["dejabug", *parole])
        with pytest.raises(SystemExit) as uscita:
            comandi.avvia()
        assert uscita.value.code == 1
        return capsys.readouterr().err

    return esegui


def dejabug(*parole, tastiera=""):
    risultato = CliRunner().invoke(comandi.app, parole, input=tastiera)
    assert risultato.exception is None, risultato.output
    return risultato.output


def test_login_salva_solo_il_token_in_un_file_leggibile_solo_dal_proprietario(backend, file_token):
    file_token.write_text("token-vecchio")
    file_token.chmod(0o644)
    schermo = dejabug("login", tastiera="io@dejabug.test\nsegretissima\n")
    assert json.loads(backend.richieste[0].content) == {"email": "io@dejabug.test", "password": "segretissima"}
    assert file_token.read_text() == "token-nuovo"
    assert file_token.stat().st_mode & 0o777 == 0o600
    assert "segretissima" not in schermo


def test_login_con_password_sbagliata_lo_dice_e_non_salva_niente(backend, file_token, monkeypatch, messaggio_errore):
    backend.stato = 401
    monkeypatch.setattr(comandi.typer, "prompt", lambda *_, **__: "sbagliata")
    assert "Email o password sbagliate" in messaggio_errore("login")
    assert not file_token.exists()


def test_cerca_senza_login_dice_di_fare_login(backend, messaggio_errore):
    assert "dejabug login" in messaggio_errore("cerca", "requests")
    assert backend.richieste == []


def test_cerca_con_il_token_scaduto_dice_di_rifare_login(backend, con_login, messaggio_errore):
    backend.stato = 401
    assert "Il login è scaduto. Scrivi: dejabug login" in messaggio_errore("cerca", "requests")


def test_cerca_con_il_backend_spento_lo_dice(backend, con_login, messaggio_errore):
    backend.spento = True
    assert "Il backend non risponde" in messaggio_errore("cerca", "requests")


def test_cerca_con_un_errore_del_backend_ne_mostra_il_numero(backend, con_login, messaggio_errore):
    backend.stato = 500
    assert "500" in messaggio_errore("cerca", "requests")


def test_cerca_un_testo_vuoto_non_chiama_il_backend(backend, con_login, messaggio_errore):
    assert "niente da cercare" in messaggio_errore("cerca", "  \n ")
    assert backend.richieste == []


def test_cerca_senza_risultati_lo_dice(backend, con_login):
    backend.trovati = []
    assert "Nessun bug trovato" in dejabug("cerca", "requests")


def test_cerca_mostra_i_risultati_nell_ordine_del_backend_con_il_nome_dell_autore(backend, con_login):
    schermo = dejabug("cerca", "requests", tastiera="q\n")
    parti = ["I MIEI BUG", " 1. ModuleNotFoundError", "BUG PUBBLICI DI ALTRI", " 2. Il bug di Anna", "di Anna"]
    posizioni = [schermo.index(parte) for parte in parti]
    assert posizioni == sorted(posizioni)
    assert backend.richieste[0].headers["Authorization"] == "Bearer token-salvato"


def test_aprire_un_risultato_lo_mostra_e_registra_una_sola_ripetizione(backend, con_login):
    schermo = dejabug("cerca", "requests", tastiera="2\n")
    assert "Il venv non era attivo" in schermo
    assert backend.ripetizioni() == ["/bug/9/ripetizioni"]


def test_invio_apre_il_primo_risultato(backend, con_login):
    dejabug("cerca", "requests", tastiera="\n")
    assert backend.ripetizioni() == ["/bug/7/ripetizioni"]


def test_uscire_senza_scegliere_non_registra_ripetizioni(backend, con_login):
    dejabug("cerca", "requests", tastiera="q\n")
    assert backend.ripetizioni() == []


@pytest.mark.parametrize("sbagliata", ["0", "3", "-1", "ciao"])
def test_una_scelta_non_valida_fa_ripetere_la_domanda(backend, con_login, sbagliata):
    assert "Scrivi un numero da 1 a 2" in dejabug("cerca", "requests", tastiera=f"{sbagliata}\n1\n")
    assert backend.ripetizioni() == ["/bug/7/ripetizioni"]


def test_di_un_errore_lungo_si_cerca_la_fine_come_sul_sito(backend, con_login):
    backend.trovati = []
    dejabug("cerca", "x" * 3000 + "\nTypeError: la fine\n")
    cercato = backend.richieste[0].url.params["q"]
    assert len(cercato) == 2000
    assert cercato.endswith("TypeError: la fine")


def test_senza_testo_si_legge_un_errore_su_piu_righe(backend, con_login):
    backend.trovati = []
    dejabug("cerca", tastiera="Traceback\n\nTypeError: \"x\" $HOME\n")
    assert backend.richieste[0].url.params["q"] == 'Traceback\n\nTypeError: "x" $HOME'


def test_un_errore_che_comincia_con_un_trattino_si_puo_cercare(backend, con_login):
    backend.trovati = []
    dejabug("cerca", "-bash: foo: command not found")
    assert backend.richieste[0].url.params["q"] == "-bash: foo: command not found"


def test_i_caratteri_di_controllo_degli_altri_non_arrivano_al_terminale(backend, con_login):
    backend.trovati = [{**DI_ANNA, "autore": "Anna\x1b[2J", "soluzione": "\x1b]0;titolo\x07ok"}]
    schermo = dejabug("cerca", "requests", tastiera="1\n")
    assert "\x1b[2J" not in schermo
    assert "\x1b]0" not in schermo


def test_l_indirizzo_del_backend_si_cambia_senza_toccare_il_codice():
    uscita = subprocess.run(
        [sys.executable, "-c", "from dejabug.api import INDIRIZZO; print(INDIRIZZO)"],
        env={**os.environ, "DEJABUG_API_URL": "https://dejabug.test/"},
        capture_output=True,
        text=True,
        check=True,
    )
    assert uscita.stdout.strip() == "https://dejabug.test"
