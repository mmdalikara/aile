"""
AZIM — Herkese açık API: not, ücret, kontenjan.
"""
from fastapi import APIRouter
from database import get_db

router = APIRouter(prefix="/api/public", tags=["public"])


def _get_setting(key: str, default: str = "") -> str:
    with get_db() as conn:
        row = conn.execute(
            "SELECT value FROM settings WHERE key = ?", (key,)
        ).fetchone()
    return row["value"] if row else default


def _get_capacity():
    with get_db() as conn:
        rows = conn.execute(
            "SELECT category, max_capacity, current_count FROM capacity"
        ).fetchall()
    return {r["category"]: {"max": r["max_capacity"], "current": r["current_count"]} for r in rows}


@router.get("/note")
def get_note():
    return {"note": _get_setting("site_note")}


@router.get("/fee")
def get_fee():
    return {"fee": float(_get_setting("fee_per_person", "200"))}


@router.get("/capacity")
def get_capacity():
    return {"capacity": _get_capacity()}
