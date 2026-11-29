from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dipendenze import utente_corrente
from app.modelli import BugDB, BugTecnologiaDB, RipetizioneDB, TecnologiaDB, UtenteDB
from app.schemi import Bug, BugDati, BugNuovo, Ripetizione, RipetizioneNuova

router = APIRouter(prefix="/bug", tags=["bug"])


def ultima_riga(errore: str) -> str:
    righe = [riga.strip() for riga in errore.splitlines() if riga.strip()]
    return righe[-1]


def trova_bug(db: Session, bug_id: int, utente: UtenteDB) -> BugDB:
    bug = db.get(BugDB, bug_id)
    if bug is None or bug.utente_id != utente.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bug non trovato")
    return bug


def scrivi_dati(bug: BugDB, dati: BugDati) -> None:
    riga = ultima_riga(dati.errore)
    bug.titolo = dati.titolo or riga[:80]
    bug.errore = dati.errore
    bug.causa = dati.causa
    bug.soluzione = dati.soluzione
    bug.errore_normalizzato = riga.lower()


def collega_tecnologie(db: Session, bug: BugDB, nomi: list[str]) -> None:
    db.execute(delete(BugTecnologiaDB).where(BugTecnologiaDB.bug_id == bug.id))
    for nome in set(nomi):
        tecnologia = db.scalar(select(TecnologiaDB).where(TecnologiaDB.nome == nome))
        if tecnologia is None:
            tecnologia = TecnologiaDB(nome=nome)
            db.add(tecnologia)
            db.flush()
        db.add(BugTecnologiaDB(bug_id=bug.id, tecnologia_id=tecnologia.id))


def bug_in_uscita(db: Session, bug: BugDB) -> Bug:
    tecnologie = db.scalars(
        select(TecnologiaDB.nome)
        .join(BugTecnologiaDB, BugTecnologiaDB.tecnologia_id == TecnologiaDB.id)
        .where(BugTecnologiaDB.bug_id == bug.id)
        .order_by(TecnologiaDB.nome)
    ).all()
    ripetizioni = db.scalar(select(func.count(RipetizioneDB.id)).where(RipetizioneDB.bug_id == bug.id))
    return Bug(
        id=bug.id,
        titolo=bug.titolo,
        errore=bug.errore,
        causa=bug.causa,
        soluzione=bug.soluzione,
        tecnologie=list(tecnologie),
        ripetizioni=ripetizioni,
    )


@router.post("", status_code=status.HTTP_201_CREATED)
def crea_bug(
    dati: BugNuovo,
    db: Session = Depends(get_db),
    utente: UtenteDB = Depends(utente_corrente),
) -> Bug:
    bug = BugDB(utente_id=utente.id)
    scrivi_dati(bug, dati)
    db.add(bug)
    db.flush()
    collega_tecnologie(db, bug, dati.tecnologie)
    db.add(RipetizioneDB(bug_id=bug.id, minuti_persi=dati.minuti_persi))
    db.commit()
    return bug_in_uscita(db, bug)


@router.get("")
def elenco_bug(
    db: Session = Depends(get_db),
    utente: UtenteDB = Depends(utente_corrente),
) -> list[Bug]:
    bugs = db.scalars(
        select(BugDB)
        .where(BugDB.utente_id == utente.id)
        .order_by(BugDB.creato_il.desc(), BugDB.id.desc())
    ).all()
    return [bug_in_uscita(db, bug) for bug in bugs]


@router.get("/{bug_id}")
def leggi_bug(
    bug_id: int,
    db: Session = Depends(get_db),
    utente: UtenteDB = Depends(utente_corrente),
) -> Bug:
    return bug_in_uscita(db, trova_bug(db, bug_id, utente))


@router.put("/{bug_id}")
def modifica_bug(
    bug_id: int,
    dati: BugDati,
    db: Session = Depends(get_db),
    utente: UtenteDB = Depends(utente_corrente),
) -> Bug:
    bug = trova_bug(db, bug_id, utente)
    scrivi_dati(bug, dati)
    bug.modificato_il = func.now()
    collega_tecnologie(db, bug, dati.tecnologie)
    db.commit()
    return bug_in_uscita(db, bug)


@router.delete("/{bug_id}", status_code=status.HTTP_204_NO_CONTENT)
def cancella_bug(
    bug_id: int,
    db: Session = Depends(get_db),
    utente: UtenteDB = Depends(utente_corrente),
) -> None:
    db.delete(trova_bug(db, bug_id, utente))
    db.commit()


@router.post("/{bug_id}/ripetizioni", status_code=status.HTTP_201_CREATED)
def aggiungi_ripetizione(
    bug_id: int,
    dati: RipetizioneNuova,
    db: Session = Depends(get_db),
    utente: UtenteDB = Depends(utente_corrente),
) -> Ripetizione:
    bug = trova_bug(db, bug_id, utente)
    ripetizione = RipetizioneDB(bug_id=bug.id, minuti_persi=dati.minuti_persi, commento=dati.commento)
    db.add(ripetizione)
    db.commit()
    db.refresh(ripetizione)
    return ripetizione
