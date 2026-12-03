<!-- README.md · Come si installa e si usa la CLI. -->

# DejaBug · CLI

Cerca dal terminale gli errori che hai già risolto, con gli stessi risultati del sito.

Serve **Python 3.13** e il backend acceso (vedi [`backend/README.md`](../backend/README.md)).

## Installazione

Dalla cartella `cli/`:

1. Crea l'ambiente: `python3 -m venv .venv && source .venv/bin/activate`
2. Installa il comando: `pip install -e .`
3. Per usarlo da qualsiasi cartella, aggiungi una scorciatoia al terminale e aprine uno nuovo:
   `echo "alias dejabug='$PWD/.venv/bin/dejabug'" >> ~/.zshrc`

## Uso

| Comando | Cosa fa |
|---|---|
| `dejabug login` | entra con l'email e la password del sito |
| `dejabug cerca "No module named 'requests'"` | cerca un errore o una parola |
| `dejabug cerca` | ti fa incollare un errore su più righe: alla fine premi Invio e Ctrl+D |
| `python main.py 2>&1 \| dejabug cerca` | cerca l'errore di un programma, senza copiarlo |
| `pbpaste \| dejabug cerca` | cerca l'errore che hai copiato (Mac) |

Scrivi il numero di un risultato per leggerlo: conta come una ripetizione. Con `q` esci senza contarla.

Se l'errore contiene `"`, `$` o apici inversi, non scriverlo tra virgolette: usa uno degli ultimi tre modi. Se una riga supera i 1000 caratteri, sul Mac usa `pbpaste`.

## Impostazioni

- **Indirizzo del backend:** `http://127.0.0.1:8000`. Per cambiarlo: `export DEJABUG_API_URL=https://...`
- **Token:** sta in `~/.dejabug-token`, leggibile solo da te, e scade dopo qualche ora. La password non viene salvata.

## Test

`pip install -e '.[test]'`, poi `pytest`. Non servono né il backend né il database.
