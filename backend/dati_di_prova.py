import argparse
import secrets
from datetime import datetime, timedelta, timezone
from getpass import getpass

from sqlalchemy import Engine, create_engine, delete, select
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session

from app.database import engine
from app.modelli import BugDB, RipetizioneDB, UtenteDB
from app.rotte.bug import collega_tecnologie, scrivi_dati
from app.schemi import BugDati
from app.sicurezza import hash_password
from bug_di_prova import ALTRI_UTENTI, BUG_DEMO


def trova_account(db: Session, email: str) -> UtenteDB:
    utente = db.scalar(select(UtenteDB).where(UtenteDB.email == email.strip().lower()))
    if utente is None:
        raise SystemExit(f"Nessun account con l'email {email}: registrati prima dal sito.")
    return utente


def aggiungi_bug(db: Session, utente: UtenteDB, voce: dict) -> None:
    dati = BugDati(**voce)
    adesso = datetime.now(timezone.utc)
    creato_il = adesso - timedelta(days=voce["giorni_fa"])
    bug = BugDB(utente_id=utente.id, creato_il=creato_il, modificato_il=creato_il)
    scrivi_dati(bug, dati)
    db.add(bug)
    db.flush()
    collega_tecnologie(db, bug, dati.tecnologie)
    ripetizioni = voce.get("ripetizioni", 1)
    intervallo = (adesso - creato_il) / ripetizioni
    for numero in range(ripetizioni):
        db.add(RipetizioneDB(bug_id=bug.id, utente_id=utente.id, data=creato_il + intervallo * numero))


def togli(db: Session, account: UtenteDB) -> None:
    for voce in BUG_DEMO:
        dati = BugDati(**voce)
        db.execute(
            delete(BugDB)
            .where(BugDB.utente_id == account.id)
            .where(BugDB.titolo == dati.titolo)
            .where(BugDB.errore == dati.errore)
        )
    db.execute(delete(UtenteDB).where(UtenteDB.email.in_([voce["email"] for voce in ALTRI_UTENTI])))


def carica(db: Session, account: UtenteDB) -> None:
    togli(db, account)
    for voce in BUG_DEMO:
        aggiungi_bug(db, account, voce)
    for voce in ALTRI_UTENTI:
        utente = UtenteDB(
            email=voce["email"],
            nome=voce["nome"],
            password_hash=hash_password(secrets.token_urlsafe(32)),
        )
        db.add(utente)
        db.flush()
        for bug in voce["bug"]:
            aggiungi_bug(db, utente, bug | {"pubblico": True})


def database_online() -> Engine:
    indirizzo = make_url(input("Indirizzo del database, con [YOUR-PASSWORD] al posto della password: ").strip())
    return create_engine(
        indirizzo.set(drivername="postgresql+psycopg", password=getpass("Password del database: ")),
        connect_args={"prepare_threshold": None, "sslmode": "require"},
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Carica o toglie i dati finti di DejaBug")
    parser.add_argument("azione", choices=["carica", "togli"])
    parser.add_argument("email", help="l'account già registrato che fa da demo")
    parser.add_argument("--online", action="store_true", help="chiede l'indirizzo del database online")
    scelte = parser.parse_args()

    database = database_online() if scelte.online else engine
    with Session(database) as db:
        account = trova_account(db, scelte.email)
        dove = f"{database.url.host or 'questo computer'}, database {database.url.database}"
        if input(f"{scelte.azione} i dati finti di {account.nome} su {dove}? (s/n) ").strip().lower() != "s":
            raise SystemExit("Non ho cambiato niente.")
        if scelte.azione == "carica":
            carica(db, account)
        else:
            togli(db, account)
        db.commit()
    print("Fatto.")


if __name__ == "__main__":
    main()
