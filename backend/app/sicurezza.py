from datetime import datetime, timedelta, timezone

import jwt
from pwdlib import PasswordHash

from app.database import impostazioni

ALGORITMO = "HS256"

hasher = PasswordHash.recommended()


def hash_password(password: str) -> str:
    return hasher.hash(password)


def verifica_password(password: str, password_hash: str) -> bool:
    return hasher.verify(password, password_hash)


def crea_token(utente_id: int) -> str:
    scadenza = datetime.now(timezone.utc) + timedelta(minutes=impostazioni.jwt_scadenza_minuti)
    dati = {"sub": str(utente_id), "exp": scadenza}
    return jwt.encode(dati, impostazioni.chiave_segreta_jwt, algorithm=ALGORITMO)


def leggi_token(token: str) -> int | None:
    try:
        dati = jwt.decode(
            token,
            impostazioni.chiave_segreta_jwt,
            algorithms=[ALGORITMO],
            options={"require": ["sub", "exp"]},
        )
    except jwt.InvalidTokenError:
        return None
    return int(dati["sub"])
