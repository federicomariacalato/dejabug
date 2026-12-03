from pathlib import Path

FILE_TOKEN = Path.home() / ".dejabug-token"


def salva_token(token: str) -> None:
    FILE_TOKEN.unlink(missing_ok=True)
    FILE_TOKEN.touch(mode=0o600)
    FILE_TOKEN.write_text(token)


def leggi_token() -> str | None:
    if not FILE_TOKEN.exists():
        return None
    return FILE_TOKEN.read_text()
