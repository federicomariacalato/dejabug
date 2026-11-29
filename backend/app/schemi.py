from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

TestoObbligatorio = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
Titolo = Annotated[str, StringConstraints(strip_whitespace=True, max_length=80)]
Tecnologia = Annotated[str, StringConstraints(strip_whitespace=True, to_lower=True, min_length=1)]
Minuti = Literal[5, 15, 30, 60, 120]


class BugDati(BaseModel):
    titolo: Titolo = ""
    errore: TestoObbligatorio
    causa: TestoObbligatorio
    soluzione: TestoObbligatorio
    tecnologie: list[Tecnologia] = Field(min_length=1)


class BugNuovo(BugDati):
    minuti_persi: Minuti | None = None


class Bug(BaseModel):
    id: int
    titolo: str
    errore: str
    causa: str
    soluzione: str
    tecnologie: list[str]
    ripetizioni: int


class RipetizioneNuova(BaseModel):
    minuti_persi: Minuti | None = None
    commento: str | None = None


class Ripetizione(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    data: datetime
    minuti_persi: int | None
    commento: str | None
