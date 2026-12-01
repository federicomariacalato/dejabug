from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.database import get_db
from app.modelli import UtenteDB
from app.sicurezza import leggi_token

schema_bearer = HTTPBearer(auto_error=False)


def utente_corrente(
    credenziali: HTTPAuthorizationCredentials | None = Depends(schema_bearer),
    db: Session = Depends(get_db),
) -> UtenteDB:
    utente_id = leggi_token(credenziali.credentials) if credenziali else None
    utente = db.get(UtenteDB, utente_id) if utente_id else None
    if utente is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Login richiesto o token non valido",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return utente
