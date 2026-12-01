from datetime import datetime
from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, Field, StringConstraints

TestoObbligatorio = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
Titolo = Annotated[str, StringConstraints(strip_whitespace=True, max_length=80)]
Tecnologia = Annotated[str, StringConstraints(strip_whitespace=True, to_lower=True, min_length=1)]
Email = Annotated[EmailStr, AfterValidator(str.lower)]
Password = Annotated[str, StringConstraints(min_length=8)]


class UtenteNuovo(BaseModel):
    email: Email
    nome: TestoObbligatorio
    password: Password


class Login(BaseModel):
    email: Annotated[str, StringConstraints(strip_whitespace=True, to_lower=True)]
    password: str


class Utente(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    nome: str
    creato_il: datetime


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class ConfermaPassword(BaseModel):
    password: str


class BugDati(BaseModel):
    titolo: Titolo = ""
    errore: TestoObbligatorio
    causa: TestoObbligatorio
    soluzione: TestoObbligatorio
    tecnologie: list[Tecnologia] = Field(min_length=1)
    pubblico: bool = False


class Bug(BaseModel):
    id: int
    titolo: str
    errore: str
    tipo_errore: str | None
    causa: str
    soluzione: str
    tecnologie: list[str]
    pubblico: bool
    mio: bool
    autore: str
    creato_il: datetime
    ripetizioni: int


class Ripetizione(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    data: datetime


class BugRipetuto(BaseModel):
    id: int
    titolo: str
    tipo_errore: str | None
    ripetizioni: int


class TipoErrore(BaseModel):
    tipo_errore: str | None
    ripetizioni: int
