"""
AZIM — Rezervasyon uygulaması. Python FastAPI backend.
"""
import os
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import init_db
from routers import public, reservations, admin, auth_router

app = FastAPI(title="AZIM Rezervasyon", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(public.router)
app.include_router(reservations.router)
app.include_router(auth_router.router)
app.include_router(admin.router)


@app.on_event("startup")
def startup():
    init_db()


@app.get("/")
def root():
    return {"app": "AZIM", "docs": "/docs"}


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
