from datetime import datetime

from sqlalchemy import false, func, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class UtenteDB(Base):
    __tablename__ = "utente"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(unique=True)
    nome: Mapped[str]
    password_hash: Mapped[str]
    creato_il: Mapped[datetime] = mapped_column(server_default=func.now())


class BugDB(Base):
    __tablename__ = "bug"

    id: Mapped[int] = mapped_column(primary_key=True)
    utente_id: Mapped[int] = mapped_column(ForeignKey("utente.id"))
    titolo: Mapped[str]
    errore: Mapped[str]
    causa: Mapped[str]
    soluzione: Mapped[str]
    errore_normalizzato: Mapped[str]
    tipo_errore: Mapped[str | None]
    pubblico: Mapped[bool] = mapped_column(server_default=false())
    creato_il: Mapped[datetime] = mapped_column(server_default=func.now())
    modificato_il: Mapped[datetime] = mapped_column(server_default=func.now())


class RipetizioneDB(Base):
    __tablename__ = "ripetizione"

    id: Mapped[int] = mapped_column(primary_key=True)
    bug_id: Mapped[int] = mapped_column(ForeignKey("bug.id"))
    utente_id: Mapped[int] = mapped_column(ForeignKey("utente.id"))
    data: Mapped[datetime] = mapped_column(server_default=func.now())


class BugTecnologiaDB(Base):
    __tablename__ = "bug_tecnologia"

    bug_id: Mapped[int] = mapped_column(ForeignKey("bug.id"), primary_key=True)
    tecnologia_id: Mapped[int] = mapped_column(ForeignKey("tecnologia.id"), primary_key=True)


class TecnologiaDB(Base):
    __tablename__ = "tecnologia"

    id: Mapped[int] = mapped_column(primary_key=True)
    nome: Mapped[str] = mapped_column(unique=True)
