import pytest
from pydantic import ValidationError

from app.database import Impostazioni

DATABASE_URL = "postgresql+psycopg:///dejabug_test"


@pytest.mark.parametrize("chiave", ["cambiami", "c" * 31])
def test_chiave_jwt_corta_rifiutata(chiave):
    with pytest.raises(ValidationError):
        Impostazioni(database_url=DATABASE_URL, chiave_segreta_jwt=chiave)


def test_chiave_jwt_di_32_caratteri_accettata():
    impostazioni = Impostazioni(database_url=DATABASE_URL, chiave_segreta_jwt="c" * 32)
    assert impostazioni.chiave_segreta_jwt == "c" * 32, \
        "Una chiave JWT di almeno 32 caratteri va bene"
