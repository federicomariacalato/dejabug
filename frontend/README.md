<!-- README.md · Come si avvia l'interfaccia web. -->
<!-- In cinque passi, con il backend già acceso, e come si mette online. -->

# DejaBug · frontend

L'interfaccia web del diario dei bug: Next.js in JavaScript, Tailwind e shadcn, con TanStack Query per caricamento ed errori e Recharts per i grafici.

Online: https://dejabug.vercel.app

Serve **Node 22** (controlla con `node --version`) e il backend acceso: segui prima `backend/README.md`.

1. Installa le librerie: `npm install`
2. Copia le impostazioni: `cp .env.example .env.local` (dentro c'è solo l'indirizzo del backend, `API_URL`)
3. Avvia l'interfaccia: `npm run dev` e apri http://localhost:3000
4. Test: `npm test`
5. Controllo dello stile del codice: `npm run lint`

## Metterlo online da zero

Prima metti online database e backend: vedi [`backend/README.md`](../backend/README.md).

1. Su Vercel importa lo stesso repository una seconda volta, con nome `dejabug`, **Root Directory** `frontend` e **Framework Preset** Next.js.
2. Aggiungi la variabile `API_URL` con l'indirizzo del backend, senza `/` alla fine.
3. Premi **Deploy**, apri l'indirizzo e prova a registrarti.

## Dove sta il codice

- `app/`: gli indirizzi del sito. Ogni `page.jsx` richiama una pagina di `pagine/`.
- `pagine/`: le pagine, una per file. Non si chiama `pages/` perché Next.js riserva quel nome.
- `components/`: i componenti, divisi per argomento. In `ui/` ci sono quelli di shadcn.

## Come parla con il backend

Il browser non chiama mai FastAPI direttamente. Chiama le rotte `/api/...` di Next, che leggono il token dal cookie `httpOnly` e inoltrano la richiesta a `API_URL` con l'header `Authorization: Bearer`. Così il JavaScript della pagina non vede mai il token, e il backend non ha bisogno del CORS.

- `proxy.js`: senza cookie le pagine rimandano a `/accesso` e le API rispondono `401`; le modifiche da un altro sito rispondono `403`.
- `app/api/`: l'inoltro generico più login, registrazione, logout e cancellazione dell'account, che salvano o cancellano il cookie.
- `lib/richiesta.js`: le richieste del browser verso `/api`, usate da TanStack Query.
