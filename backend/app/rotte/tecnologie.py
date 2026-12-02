from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dipendenze import utente_corrente
from app.modelli import BugDB, BugTecnologiaDB, TecnologiaDB, UtenteDB

router = APIRouter(prefix="/tecnologie", tags=["tecnologie"])


@router.get("")
def elenco_tecnologie(
    inizio: str = Query("", max_length=30),
    db: Session = Depends(get_db),
    utente: UtenteDB = Depends(utente_corrente),
) -> list[str]:
    nomi = db.scalars(
        select(TecnologiaDB.nome)
        .join(BugTecnologiaDB, BugTecnologiaDB.tecnologia_id == TecnologiaDB.id)
        .join(BugDB, BugDB.id == BugTecnologiaDB.bug_id)
        .where(BugDB.utente_id == utente.id)
        .where(TecnologiaDB.nome.startswith(inizio.strip().lower(), autoescape=True))
        .distinct()
        .order_by(TecnologiaDB.nome)
    ).all()
    return list(nomi)
