from fastapi import FastAPI

from app.rotte import bug, statistiche, tecnologie, utenti

app = FastAPI(title="DejaBug")

app.include_router(utenti.router)
app.include_router(bug.router)
app.include_router(tecnologie.router)
app.include_router(statistiche.router)


@app.get("/salute", tags=["salute"])
def salute() -> dict[str, str]:
    return {"stato": "ok"}
