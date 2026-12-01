from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dipendenze import utente_corrente
from app.modelli import BugDB, RipetizioneDB, UtenteDB
from app.schemi import BugRipetuto, TipoErrore

router = APIRouter(prefix="/statistiche", tags=["statistiche"])


@router.get("/ripetuti")
def errori_ripetuti(
    db: Session = Depends(get_db),
    utente: UtenteDB = Depends(utente_corrente),
) -> list[BugRipetuto]:
    ripetizioni = func.count(RipetizioneDB.id)
    righe = db.execute(
        select(BugDB.id, BugDB.titolo, BugDB.tipo_errore, ripetizioni.label("ripetizioni"))
        .join(RipetizioneDB, RipetizioneDB.bug_id == BugDB.id)
        .where(BugDB.utente_id == utente.id)
        .where(RipetizioneDB.utente_id == utente.id)
        .group_by(BugDB.id)
        .having(ripetizioni > 1)
        .order_by(ripetizioni.desc(), BugDB.creato_il.desc(), BugDB.id.desc())
    ).all()
    return [
        BugRipetuto(
            id=riga.id,
            titolo=riga.titolo,
            tipo_errore=riga.tipo_errore,
            ripetizioni=riga.ripetizioni,
        )
        for riga in righe
    ]


@router.get("/tipi")
def tipi_di_errore(
    db: Session = Depends(get_db),
    utente: UtenteDB = Depends(utente_corrente),
) -> list[TipoErrore]:
    ripetizioni = func.count(RipetizioneDB.id)
    righe = db.execute(
        select(BugDB.tipo_errore, ripetizioni.label("ripetizioni"))
        .join(RipetizioneDB, RipetizioneDB.bug_id == BugDB.id)
        .where(RipetizioneDB.utente_id == utente.id)
        .group_by(BugDB.tipo_errore)
        .order_by(ripetizioni.desc(), BugDB.tipo_errore.nulls_last())
    ).all()
    return [TipoErrore(tipo_errore=riga.tipo_errore, ripetizioni=riga.ripetizioni) for riga in righe]
