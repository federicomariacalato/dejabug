<!-- ROADMAP.md · Gli step per costruire DejaBug, uno alla volta. -->
<!-- Ogni step è un incremento che funziona da solo, con il suo branch. -->

# DejaBug · roadmap

Metodo agile: ogni step aggiunge qualcosa che funziona e si prova. Ogni step ha un branch suo, che si unisce a `main` quando i test passano.

| # | Step | Stato | Branch | Serve prima |
|---|---|---|---|---|
| 0 | Preparazione | ✅ fatto | `preparazione` | — |
| 1 | Rotte API dei bug | ✅ fatto | `rotte-api` | 0 |
| 2 | Ricerca per somiglianza | da fare | `ricerca` | 1 |
| 3 | Login e account | da fare | `login` | 1 |
| 4 | Statistiche | da fare | `statistiche` | 1 |
| 5 | Deploy del backend | da fare | `deploy` | 2, 3, 4 |
| 6 | Interfaccia React: account e bug | da fare | `react-bug` | 5 |
| 7 | Interfaccia React: ricerca e statistiche | da fare | `react-ricerca` | 6 |
| 8 | CLI `dejabug cerca` | da fare | `cli` | 5 |
| 9 | Rifinitura dell'MVP | da fare | `rifinitura` | 7, 8 |

Gli step 2, 3 e 4 toccano file diversi e si possono fare in qualsiasi ordine. Lo stesso vale per il 7 e l'8.

---

## 0 · Preparazione ✅

- `.gitignore`, `requirements.txt`, `.env.example`, `README.md`, `pytest.ini`, `CANVAS.md`
- `schema.sql` con le cinque tabelle: `utente`, `bug`, `tecnologia`, `bug_tecnologia`, `ripetizione`

## 1 · Rotte API dei bug ✅

- Modelli SQLAlchemy, stampi Pydantic, `utente_corrente` provvisorio (sempre l'utente 1)
- `POST /bug`, `GET /bug`, `GET /bug/{id}`, `PUT /bug/{id}`, `DELETE /bug/{id}`
- `POST /bug/{id}/ripetizioni` ("Mi è ricapitato") e `GET /tecnologie?inizio=` (autocompletamento)
- 46 test su `dejabug_test`

## 2 · Ricerca per somiglianza

**Obiettivo:** incolli un errore e trovi i tuoi bug simili, anche se percorsi e numeri sono diversi.

- `app/normalizza.py`: la funzione `normalizza_errore` completa.
  - Prende l'ultima riga non vuota e la mette in minuscolo.
  - Sostituisce percorsi, numeri e indirizzi esadecimali con segnaposto. Le stringhe tra virgolette restano.
  - Va usata al salvataggio al posto della versione semplice di oggi (`riga.lower()`).
- `GET /bug/cerca?q=...`:
  - l'errore incollato si normalizza e si confronta con `similarity` di `pg_trgm`;
  - una parola si cerca anche in titolo, causa e soluzione, con `ILIKE`;
  - risultati solo dell'utente, dal più simile.
- Test di `normalizza_errore` e della ricerca.

**Finito quando:**
- lo stesso `ModuleNotFoundError` nato in due progetti diversi si ritrova;
- una parola trova i bug che la contengono, senza badare a maiuscole e minuscole;
- i bug degli altri utenti non compaiono.

## 3 · Login e account

**Obiettivo:** ognuno ha il suo diario, e senza login non si vede niente.

- `app/sicurezza.py`:
  - hash della password con argon2 (pwdlib);
  - `crea_token` (JWT con `sub` ed `exp`, 240 minuti);
  - lettura del token.
- `POST /utenti` (registrazione, con l'email in minuscolo), `POST /login`, `GET /utenti/io`
- `DELETE /utenti/io`: chiede di reinserire la password e cancella anche bug e ripetizioni, a cascata.
- `utente_corrente` legge il token invece di restituire l'utente 1. Se l'utente non esiste più risponde `401`. Le rotte dei bug non cambiano.
- `CHIAVE_SEGRETA_JWT` e `JWT_SCADENZA_MINUTI` letti dal `.env`.
- I test esistenti passano un token, oppure sostituiscono `utente_corrente` con `dependency_overrides`.

**Finito quando:**
- senza token o con una password sbagliata si riceve `401`;
- dopo la cancellazione dell'account il vecchio token non funziona più.

## 4 · Statistiche

**Obiettivo:** vedi quali errori ripeti e quanto tempo ti fanno perdere.

- `GET /statistiche/ripetuti`: i bug con più di una ripetizione, ordinati per numero di ripetizioni.
- `GET /statistiche/minuti`: i minuti persi per settimana. Le settimane si calcolano con `date_trunc('week', data AT TIME ZONE 'Europe/Rome')`.
- Test con ripetizioni messe a cavallo di due settimane.

**Finito quando:** i numeri corrispondono alle ripetizioni salvate, e un utente vede solo i suoi.

## 5 · Deploy del backend

**Obiettivo:** l'API è online, con un indirizzo pubblico in HTTPS.

- Scegliere il database (Supabase, Neon o simili) ed eseguire `schema.sql`.
- Scegliere dove far girare FastAPI (Render o simili), con `DATABASE_URL` e `CHIAVE_SEGRETA_JWT` impostati sul servizio.
- CORS aperto solo all'indirizzo del frontend. `/salute` serve al servizio per controllare che l'app sia viva.
- Nel `README`: come si ricrea tutto da zero in pochi minuti.

**Finito quando:** da Postman, sull'indirizzo pubblico, ti registri, fai login e crei un bug.

## 6 · Interfaccia React: account e bug

**Obiettivo:** usi il diario dal browser.

- Progetto in `frontend/`: registrazione, login (il token si salva nel browser), logout
- Elenco dei miei bug, dettaglio, form di creazione e modifica:
  - campi obbligatori segnalati;
  - autocompletamento delle tecnologie;
  - minuti persi tra le opzioni fisse.
- Pulsante "Mi è ricapitato" con commento facoltativo, e cancellazione di un bug
- Cancellazione dell'account, reinserendo la password
- Pensata per il computer: dal telefono non si rompe.

**Finito quando:** le user story 1, 2 e 3 funzionano dal browser.

## 7 · Interfaccia React: ricerca e statistiche

- Casella di ricerca in cui incolli un errore o scrivi una parola. Se non c'è nessun risultato, un messaggio lo dice. Da ogni risultato c'è "Mi è ricapitato".
- Pagina delle statistiche con due grafici: errori ripetuti e minuti persi per settimana.
- Deploy del frontend.

**Finito quando:** le user story 4 e 5 funzionano dal browser, online.

## 8 · CLI `dejabug cerca`

**Obiettivo:** cerchi dal terminale, dove nascono gli errori.

- `dejabug login`: salva il token in un file nella cartella home, leggibile solo da te.
- `dejabug cerca "<errore>"`: usa la stessa API e mostra gli stessi risultati del web.
- Installabile con `pip install -e .`.

**Finito quando:** `dejabug cerca` dà gli stessi risultati della ricerca web, e senza login dice di fare login.

## 9 · Rifinitura dell'MVP

- Dati di prova da caricare con un comando, per una demo
- `README` e `CANVAS.md` aggiornati, con il link all'app online
- Controllo della sicurezza:
  - nessun segreto su GitHub;
  - ogni rotta filtra per utente;
  - i token scadono.
- Rilettura delle cinque user story: ognuna fa quello che dice il suo "Finita quando".

---

## Dopo l'MVP

Bug pubblici (gli altri utenti li possono solo leggere, e il form avvisa prima di rendere pubblico un bug), commenti, valutazioni e contatore "ho avuto lo stesso bug", filtro e grafico per tecnologia, esportazione dei bug, responsive completo.
