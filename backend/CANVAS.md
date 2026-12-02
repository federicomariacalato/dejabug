<!-- CANVAS.md · Il canvas del capitolo 1: l'app in una pagina. -->
<!-- Chi apre la cartella capisce cos'è. -->

# DejaBug · il diario dei bug

**In una frase:** DejaBug ti fa ritrovare in pochi secondi la soluzione degli errori che hai già risolto e ti mostra quali ripeti più spesso.

## Problema
Chi impara a programmare rincontra errori già risolti, ma non ne ricorda più causa e soluzione: gli appunti sono sparsi tra note, chat e file e non si possono cercare. Così rifà da capo la stessa ricerca e non sa quali errori ripete.

## Utente
Uno studente di coding (corso, bootcamp, autodidatta) o uno sviluppatore junior, che incontra molti errori ogni giorno e ritrova spesso quelli già visti.

## MVP
- Registrazione, login e cancellazione dell'account (reinserendo la password)
- Registrare un bug, modificarlo e cancellarlo: errore, causa, soluzione e almeno una tecnologia obbligatori; titolo e tipo di errore ricavati dall'ultima riga dell'errore; privato di default, pubblico dopo un avviso sui dati sensibili
- Tecnologie (git, python, java...) in minuscolo, con autocompletamento da quelle già usate
- Badge per il tipo di errore e per le tecnologie
- Ricerca per somiglianza, nei miei bug e in quelli pubblici degli altri: incolli un errore e trovi quelli simili, anche se percorsi e numeri di riga sono diversi
- Ripetizioni contate dalla ricerca: aprire un bug dai risultati conta come una ripetizione per chi lo apre
- Statistiche: errori ripetuti e tipi di errore cercati
- Piccola CLI per cercare dal terminale: `dejabug cerca "<errore>"`
- Interfaccia pensata per il computer, rapida (meno click possibile)

## Fuori dall'MVP
Commenti, valutazioni e contatore "ho avuto lo stesso bug", esportazione, filtro e grafico per tecnologia, controllo automatico dei dati sensibili, suggerimenti con l'AI, login con Google o GitHub, app mobile, responsive completo.

## Stack
FastAPI (backend) · PostgreSQL con `pg_trgm` (database e ricerca) · React (interfaccia web) · Python (CLI)

## Database
Le tabelle sono in [`schema.sql`](schema.sql):
- `utente`: chi usa l'app
- `bug`: la scheda di un errore (errore, causa, soluzione, pubblico sì/no, più errore normalizzato e tipo di errore calcolati dall'API)
- `tecnologia`: git, python, java..., condivise tra tutti
- `bug_tecnologia`: quali tecnologie ha ogni bug
- `ripetizione`: ogni volta che qualcuno apre un bug dai risultati della ricerca (la prima si crea con il bug)

## Come lo costruisco
Metodo agile, un incremento funzionante alla volta:
schema → API → ricerca → login → deploy → React → CLI

## Sicurezza
Password salvate solo come hash (argon2) · token JWT che scade dopo qualche ora · un bug privato lo vede solo l'autore, uno pubblico gli altri lo possono solo leggere · degli altri si mostra solo il nome, mai l'email · segreti nel file `.env`, mai su GitHub.
