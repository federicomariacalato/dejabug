from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session


class Impostazioni(BaseSettings):
    model_config = SettingsConfigDict(env_file=Path(__file__).parent.parent / ".env", extra="ignore")

    database_url: str
    chiave_segreta_jwt: str = Field(min_length=32)
    jwt_scadenza_minuti: int = 240


impostazioni = Impostazioni()

engine = create_engine(
    impostazioni.database_url,
    pool_pre_ping=True,
    connect_args={"prepare_threshold": None},
)


class Base(DeclarativeBase):
    pass


def get_db():
    with Session(engine) as db:
        yield db
