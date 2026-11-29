from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.modelli import UtenteDB


def utente_corrente(db: Session = Depends(get_db)) -> UtenteDB:
    utente = db.get(UtenteDB, 1)
    if utente is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Utente non trovato")
    return utente
