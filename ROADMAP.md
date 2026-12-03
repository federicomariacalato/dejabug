<!-- ROADMAP.md · Gli step per costruire DejaBug, uno alla volta. -->
<!-- Ogni step è un incremento che funziona da solo, con il suo branch. -->

# DejaBug · roadmap

Metodo agile: ogni step aggiunge qualcosa che funziona e si prova. Ogni step ha un branch suo, che si unisce a `main` quando i test passano.

| # | Step | Stato | Branch | Serve prima |
|---|---|---|---|---|
| 0 | Preparazione | ✅ fatto | `preparazione` | — |
| 1 | Rotte API dei bug | ✅ fatto | `rotte-api` | 0 |
| 2 | Ricerca per somiglianza | ✅ fatto | `ricerca` | 1 |
| 2b | Bug pubblici e ripetizioni dalla ricerca | ✅ fatto | `bug-pubblici` | 2 |
| 3 | Login e account | ✅ fatto | `login` | 1 |
| 4 | Statistiche | ✅ fatto | `statistiche` | 2b |
| 5 | Interfaccia React: account e bug | ✅ fatto | `react-bug` | 2b, 3, 4 |
| 6 | Interfaccia React: ricerca e statistiche | ✅ fatto | `react-ricerca` | 5 |
| 7 | CLI `dejabug cerca` | ✅ fatto | `cli` | 3 |
| 8 | Deploy di backend e frontend | ✅ fatto | `deploy` | 6, 7 |
| 9 | Rifinitura dell'MVP | da fare | `rifinitura` | 8 |

Lo step 3 tocca file diversi dal 2 e dal 2b, e si può fare in qualsiasi momento dopo l'1. Il 4 aspetta il 2b, perché le statistiche contano le ripetizioni aperte dalla ricerca. La CLI (7) si può fare anche prima o insieme all'interfaccia React (5 e 6).

Il deploy (2 dic) è spostato alla fine: frontend e CLI si sviluppano contro il backend in locale, e poi backend e frontend vanno online insieme, in uno step solo.

Dopo il confronto con un senior developer (30 nov) l'MVP è cambiato: l'app deve essere rapida, il pulsante "Mi è ricapitato" e i minuti persi spariscono, la ripetizione si conta quando apri un bug dalla ricerca, arrivano i badge del tipo di errore e i bug pubblici. I documenti in `dejabug_doc` sono già aggiornati.

---

## 0 · Preparazione ✅

- `.gitignore`, `requirements.txt`, `.env.example`, `README.md`, `pytest.ini`, `CANVAS.md`
- `schema.sql` con le cinque tabelle: `utente`, `bug`, `tecnologia`, `bug_tecnologia`, `ripetizione`

## 1 · Rotte API dei bug ✅

- Modelli SQLAlchemy, stampi Pydantic, `utente_corrente` provvisorio (sempre l'utente 1)
- `POST /bug`, `GET /bug`, `GET /bug/{id}`, `PUT /bug/{id}`, `DELETE /bug/{id}`
- `POST /bug/{id}/ripetizioni` ("Mi è ricapitato") e `GET /tecnologie?inizio=` (autocompletamento)
- 46 test su `dejabug_test`

## 2 · Ricerca per somiglianza ✅

**Obiettivo:** incolli un errore e trovi i tuoi bug simili, anche se percorsi e numeri sono diversi.

- `app/normalizza.py`: la funzione `normalizza_errore` completa.
  - Prende l'ultima riga non vuota e la mette in minuscolo.
  - Sostituisce percorsi, numeri e indirizzi esadecimali con segnaposto. Le stringhe tra virgolette restano.
  - Va usata al salvataggio al posto della versione semplice di oggi (`riga.lower()`).
- `GET /bug/cerca?q=...`:
  - l'errore incollato si normalizza e si confronta con `similarity` di `pg_trgm`, con soglia 0,8;
  - una parola si cerca anche in titolo, errore, causa e soluzione, con `ILIKE`;
  - una query sola per le due ricerche; risultati solo dell'utente, dal più simile.
- Test di `normalizza_errore` e della ricerca.

**Finito quando:**
- lo stesso `ModuleNotFoundError` nato in due progetti diversi si ritrova;
- una parola trova i bug che la contengono, senza badare a maiuscole e minuscole;
- i bug degli altri utenti non compaiono.

## 2b · Bug pubblici e ripetizioni dalla ricerca ✅

**Obiettivo:** trovi anche i bug pubblici degli altri, e ogni bug che apri dalla ricerca conta come ripetizione, senza click in più.

- `schema.sql`, modelli e stampi:
  - `bug`: `pubblico` (falso di default) e `tipo_errore` (può mancare);
  - `ripetizione`: via `minuti_persi` e `commento`, arriva `utente_id` (chi ha aperto il bug).
- `tipo_errore` ricavato al salvataggio dall'ultima riga: il nome dell'eccezione (`TypeError`, `ModuleNotFoundError`; per git `fatal`).
- `BugNuovo` sparisce: `POST` e `PUT` usano `BugDati`, che riceve `pubblico` (un `PUT` senza `pubblico` rende il bug privato). `Bug` in uscita restituisce anche `tipo_errore`, `pubblico`, `mio`, `autore` (solo il nome) e `creato_il`; `ripetizioni` conta solo le aperture di chi guarda.
- `GET /bug/cerca`: cerca nei miei bug e nei pubblici degli altri, prima i miei, poi dal più simile.
- `GET /bug/{id}`: un bug pubblico di un altro si può leggere. `PUT` e `DELETE` restano solo per l'autore: `403` su un bug pubblico di un altro, `404` su uno privato (come se non esistesse).
- `POST /bug/{id}/ripetizioni`: senza corpo, registra un'apertura dalla ricerca a nome di chi la fa. Funziona anche sui bug pubblici degli altri.
- Test aggiornati: quelli dei minuti e dei commenti spariscono, arrivano quelli di `tipo_errore`, dei bug pubblici e delle aperture.

**Finito quando:**
- un bug pubblico di un altro compare nella mia ricerca, dopo i miei, e lo posso leggere ma non modificare né cancellare;
- un bug privato di un altro non compare mai;
- aprire un bug pubblico di un altro aggiunge una ripetizione a me, non all'autore.

## 3 · Login e account ✅

**Obiettivo:** ognuno ha il suo diario, e senza login non si vede niente.

- `app/sicurezza.py`:
  - hash della password con argon2 (pwdlib);
  - `crea_token` (JWT con `sub` ed `exp`, 240 minuti);
  - lettura del token.
- `POST /utenti` (registrazione, con l'email in minuscolo; `409` se l'email è già usata), `POST /login` (JSON con `email` e `password`; email sconosciuta e password sbagliata danno lo stesso `401`), `GET /utenti/io`
- `DELETE /utenti/io`: chiede di reinserire la password (`403` se è sbagliata, così il frontend non fa il logout) e cancella, a cascata, i suoi bug e le ripetizioni che ha aperto lui.
- `utente_corrente` legge il token (`HTTPBearer`: su `/docs` si incolla il token in Authorize) invece di restituire l'utente 1. Se l'utente non esiste più risponde `401`. Le rotte dei bug non cambiano.
- `CHIAVE_SEGRETA_JWT` e `JWT_SCADENZA_MINUTI` letti dal `.env`.
- I test esistenti passano un token: il `client` di `conftest.py` ha quello dell'utente 1, il `client` `anonimo` nessuno.

**Finito quando:**
- senza token o con una password sbagliata si riceve `401`;
- dopo la cancellazione dell'account il vecchio token non funziona più.

## 4 · Statistiche ✅

**Obiettivo:** vedi quali errori ripeti e quali tipi di errore cerchi più spesso.

- `app/rotte/statistiche.py`, con gli stampi `BugRipetuto` e `TipoErrore`. Ogni rotta fa una query sola con `GROUP BY` e conta solo le righe di `ripetizione` con il mio `utente_id`.
- `GET /statistiche/ripetuti`: i miei bug con più di una ripetizione aperta da me (`HAVING > 1`), ordinati per numero di ripetizioni. Restituisce `id`, `titolo`, `tipo_errore` e `ripetizioni`.
- `GET /statistiche/tipi`: le ripetizioni aperte da me raggruppate per `tipo_errore`, compresi i bug pubblici degli altri. Restituisce `tipo_errore` e `ripetizioni`.
  - I bug senza `tipo_errore` formano un solo gruppo `null` (il frontend lo mostrerà come "Senza tipo"), così la somma torna con le ripetizioni salvate.
  - Conta anche la creazione del bug, che è la sua prima ripetizione.
- Test con aperture di due utenti diversi sullo stesso bug pubblico (15 test nuovi).

**Finito quando:** i numeri corrispondono alle ripetizioni salvate, e le aperture degli altri sui miei bug pubblici non contano nelle mie statistiche.

## 5 · Interfaccia React: account e bug ✅

**Obiettivo:** usi il diario dal browser, con meno click possibile.

- Progetto in `frontend/`: registrazione, login (il token sta in un cookie `httpOnly`), logout
- Struttura della bozza su Claude Design: barra in alto, sidebar a sinistra, contenuto al centro.
- Elenco dei miei bug, dettaglio, form di creazione e modifica:
  - campi obbligatori segnalati;
  - autocompletamento delle tecnologie;
  - badge del tipo di errore e delle tecnologie;
  - interruttore "pubblico", che prima apre una finestra con l'avviso sui dati sensibili.
- Cancellazione di un bug
- Cancellazione dell'account, reinserendo la password
- Pensata per il computer: dal telefono non si rompe.

**Finito quando:** le user story 1, 2 e 3 funzionano dal browser.

## 6 · Interfaccia React: ricerca e statistiche ✅

- Ricerca in una finestra modale, che si apre da ogni pagina (anche con ⌘K / Ctrl+K): incolli un errore o scrivi una parola. Prima i miei bug, poi i pubblici degli altri con il nome dell'autore. Aprire un risultato registra la ripetizione.
- Se non c'è nessun risultato, un messaggio lo dice e "Registra" apre il form con l'errore già compilato.
- Pagina delle statistiche con due grafici: errori ripetuti e tipi di errore cercati.

**Finito quando:** le user story 4 e 5 funzionano dal browser, in locale.

## 7 · CLI `dejabug cerca` ✅

**Obiettivo:** cerchi dal terminale, dove nascono gli errori.

- `dejabug login`: salva il token in un file nella cartella home, leggibile solo da te.
- `dejabug cerca "<errore>"`: usa la stessa API e mostra gli stessi risultati del web. Scegliendo un risultato per leggerlo, si registra la ripetizione.
- Installabile con `pip install -e .`.

**Finito quando:** `dejabug cerca` dà gli stessi risultati della ricerca web, e senza login dice di fare login.

## 8 · Deploy di backend e frontend ✅

**Obiettivo:** DejaBug è online, con un indirizzo pubblico in HTTPS, e la CLI lo usa.

- Database su Supabase, in Irlanda, creato con `schema.sql`.
- FastAPI su Vercel (https://dejabug-api.vercel.app), con `DATABASE_URL` e `CHIAVE_SEGRETA_JWT` impostati sul servizio. `/salute` serve a controllare che l'app sia viva.
- Frontend su Vercel (https://dejabug.vercel.app), con `API_URL` verso il backend.
- Niente CORS: il browser parla solo con le rotte `/api` di Next, che inoltrano a FastAPI.
- La CLI punta all'indirizzo online.
- Nei `README`: come si ricrea tutto da zero in pochi minuti.

**Finito quando:** dal browser, sull'indirizzo pubblico, ti registri, fai login, crei un bug e lo ritrovi con la ricerca; `dejabug cerca` dà gli stessi risultati.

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

Commenti sui bug pubblici, valutazioni e contatore "ho avuto lo stesso bug", filtro e grafico per tecnologia, esportazione dei bug, controllo automatico dei dati sensibili negli errori, responsive completo.
