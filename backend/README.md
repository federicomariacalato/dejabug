<!-- README.md · Come si avvia il progetto. -->
<!-- In sei passi, e come si mette online. -->

# DejaBug · backend

Il diario dei bug: ritrova in pochi secondi la soluzione degli errori che hai già risolto.

Online: https://dejabug-api.vercel.app/salute

Serve **Python 3.13** (controlla con `python3 --version`) e un database PostgreSQL.

1. Crea l'ambiente: `python3 -m venv .venv && source .venv/bin/activate`
2. Installa le librerie: `pip install -r requirements.txt`
3. Copia le impostazioni: `cp .env.example .env` e scrivi in `.env` i valori veri (la chiave JWT si genera con il comando scritto lì, e deve avere almeno 32 caratteri)
4. Crea le tabelle eseguendo `schema.sql` sul tuo database PostgreSQL
5. Avvia l'API: `fastapi dev app/main.py` (documentazione su http://127.0.0.1:8000/docs)
6. Test: crea una volta il database vuoto `createdb dejabug_test`, poi `pytest`. I test lo svuotano e lo ricreano da `schema.sql` a ogni prova: non usare mai il database vero.

## Dati di prova

Riempiono un account già registrato con bug finti e aggiungono altri tre utenti con bug pubblici:

- `python dati_di_prova.py carica email@account` li carica; ripeterlo non crea doppioni;
- `python dati_di_prova.py togli email@account` li toglie e lascia i bug veri;
- con `--online` in fondo, il comando chiede l'indirizzo e la password del database online.

I testi sono in `bug_di_prova.py`.

## Metterlo online da zero

Servono un account gratuito su Supabase (database) e uno su Vercel (backend e frontend). Prima il database, poi il backend, poi il frontend (vedi [`frontend/README.md`](../frontend/README.md)).

**Database, su Supabase**

1. Crea un progetto in Irlanda (`eu-west-1`) e salva la password. Con un'altra regione, cambia anche `regions` nei due `vercel.json`.
2. Disattiva **Enable Data API**: è un'API di Supabase che DejaBug non usa e che potrebbe esporre le tabelle.
3. Esegui `schema.sql` nell'SQL Editor. Se chiede di RLS, attivala.
4. In **Connect → Direct → Transaction pooler** copia l'indirizzo con la porta `6543`.

**Backend, su Vercel**

1. Importa il repository da GitHub, con nome `dejabug-api`, **Root Directory** `backend` e **Framework Preset** FastAPI.
2. Aggiungi le variabili d'ambiente:
   - `DATABASE_URL`: l'indirizzo copiato, con `postgresql+psycopg://` all'inizio, la password vera e `?sslmode=require` alla fine;
   - `CHIAVE_SEGRETA_JWT`: una chiave nuova, diversa da quella locale (il comando è in `.env.example`).
3. Premi **Deploy** e apri `/salute`: deve rispondere `{"stato":"ok"}`.

Poi ogni push su `main` aggiorna il sito da solo. I segreti stanno solo nelle impostazioni di Vercel, mai su GitHub.

Supabase mette in pausa i progetti gratuiti poco usati per 7 giorni: si riattivano dalla dashboard, con i dati intatti, entro un anno.
