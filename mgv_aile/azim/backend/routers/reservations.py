"""
AZIM — Rezervasyon API. Her fert tek tek: ad, soyad, cinsiyet, doğum yılı, ailedeki konum (anne/baba/çocuk/diğer).
0-11 yaş ücretsiz; 12+ ücretli. Kontenjan bay/bayan/çocuk.
"""
from datetime import date
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from database import get_db

router = APIRouter(prefix="/api/reservations", tags=["reservations"])

FREE_AGE_MAX = 11  # 0-11 yaş ücretsiz
CURRENT_YEAR = date.today().year
ROLES = ("anne", "baba", "cocuk", "diger")
GENDERS = ("erkek", "kadin")


def _get_fee() -> float:
    with get_db() as conn:
        row = conn.execute("SELECT value FROM settings WHERE key = ?", ("fee_per_person",)).fetchone()
    return float(row["value"]) if row else 200.0


def _get_capacity_map():
    with get_db() as conn:
        rows = conn.execute(
            "SELECT category, max_capacity, current_count FROM capacity"
        ).fetchall()
    return {r["category"]: {"max": r["max_capacity"], "current": r["current_count"]} for r in rows}


def _age_from_year(birth_year: int | None) -> int | None:
    if birth_year is None:
        return None
    return CURRENT_YEAR - birth_year


def _category_for_member(gender: str, birth_year: int | None) -> str | None:
    """Kontenjan kategorisi: bay (12+ erkek), bayan (12+ kadın), cocuk (0-11)."""
    age = _age_from_year(birth_year)
    if age is None:
        return None
    g = (gender or "").strip().lower()
    if age <= FREE_AGE_MAX:
        return "cocuk"
    if g in ("erkek", "e", "male"):
        return "bay"
    if g in ("kadin", "kadın", "k", "female"):
        return "bayan"
    return None


class MemberCreate(BaseModel):
    first_name: str = Field(..., min_length=1)
    last_name: str = Field(..., min_length=1)
    gender: str = Field(..., min_length=1)   # erkek / kadın
    birth_year: int | None = Field(None, ge=1900, le=9999)
    role: str = Field(..., pattern="^(anne|baba|cocuk|diger)$")  # ailedeki konum


class ReservationCreate(BaseModel):
    contact_name: str = Field(..., min_length=1)
    contact_phone: str = Field(..., min_length=1)
    contact_email: str | None = None
    members: list[MemberCreate] = Field(..., min_length=1)


def _norm_phone(s: str) -> str:
    return "".join(c for c in s if c.isdigit())[-10:] if s else ""


@router.post("/")
def create_reservation(body: ReservationCreate):
    phone = _norm_phone(body.contact_phone)
    if len(phone) != 10 or phone.startswith("0"):
        raise HTTPException(400, "Telefon başında 0 olmadan tam 10 haneli olmalı (örn: 5xxxxxxxxx)")

    fee = _get_fee()
    counts = {"bay": 0, "bayan": 0, "cocuk": 0}
    total_amount = 0.0

    for m in body.members:
        cat = _category_for_member(m.gender, m.birth_year)
        if cat:
            counts[cat] += 1
        if _age_from_year(m.birth_year) is not None and _age_from_year(m.birth_year) > FREE_AGE_MAX:
            total_amount += fee

    cap = _get_capacity_map()
    for cat, n in counts.items():
        if n <= 0:
            continue
        c = cap.get(cat, {})
        mx = c.get("max") or 0
        cur = c.get("current") or 0
        if mx > 0 and cur + n > mx:
            msgs = {"bay": "Bay", "bayan": "Bayan", "cocuk": "Çocuk"}
            raise HTTPException(400, f"{msgs.get(cat, cat)} kontenjanı dolu")

    with get_db() as conn:
        conn.execute(
            """INSERT INTO reservations (
                contact_name, contact_phone, contact_email,
                count_bay, count_bayan, count_cocuk, total_amount, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')""",
            (
                body.contact_name.strip(),
                phone,
                (body.contact_email or "").strip() or None,
                counts["bay"],
                counts["bayan"],
                counts["cocuk"],
                total_amount,
            ),
        )
        rid = conn.execute("SELECT last_insert_rowid()").fetchone()[0]

        for m in body.members:
            conn.execute(
                """INSERT INTO family_members (reservation_id, first_name, last_name, gender, birth_year, role)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                (rid, m.first_name.strip(), m.last_name.strip(), m.gender.strip(), m.birth_year, m.role),
            )

        for cat, n in [("bay", counts["bay"]), ("bayan", counts["bayan"]), ("cocuk", counts["cocuk"])]:
            if n > 0:
                conn.execute(
                    "UPDATE capacity SET current_count = current_count + ?, updated_at = datetime('now') WHERE category = ?",
                    (n, cat),
                )

    return {"success": True, "reservationId": rid, "message": "Rezervasyon alındı."}
