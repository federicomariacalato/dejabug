from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dipendenze import utente_corrente
from app.modelli import UtenteDB
from app.schemi import ConfermaPassword, Login, Token, Utente, UtenteNuovo
from app.sicurezza import crea_token, hash_password, verifica_password

router = APIRouter(tags=["utenti"])


@router.post("/utenti", status_code=status.HTTP_201_CREATED)
def registra(dati: UtenteNuovo, db: Session = Depends(get_db)) -> Utente:
    if db.scalar(select(UtenteDB).where(UtenteDB.email == dati.email)) is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email già registrata")
    utente = UtenteDB(email=dati.email, nome=dati.nome, password_hash=hash_password(dati.password))
    db.add(utente)
    db.commit()
    db.refresh(utente)
    return utente


@router.post("/login")
def login(dati: Login, db: Session = Depends(get_db)) -> Token:
    utente = db.scalar(select(UtenteDB).where(UtenteDB.email == dati.email))
    if utente is None or not verifica_password(dati.password, utente.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email o password sbagliate",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return Token(access_token=crea_token(utente.id))


@router.get("/utenti/io")
def io(utente: UtenteDB = Depends(utente_corrente)) -> Utente:
    return utente


@router.delete("/utenti/io", status_code=status.HTTP_204_NO_CONTENT)
def cancella_account(
    dati: ConfermaPassword,
    db: Session = Depends(get_db),
    utente: UtenteDB = Depends(utente_corrente),
) -> None:
    if not verifica_password(dati.password, utente.password_hash):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Password sbagliata")
    db.delete(utente)
    db.commit()
