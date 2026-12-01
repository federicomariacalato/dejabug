from fastapi import FastAPI

from app.rotte import bug, tecnologie, utenti

app = FastAPI(title="DejaBug")

app.include_router(utenti.router)
app.include_router(bug.router)
app.include_router(tecnologie.router)


@app.get("/salute", tags=["salute"])
def salute() -> dict[str, str]:
    return {"stato": "ok"}
