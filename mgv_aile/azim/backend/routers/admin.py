"""
AZIM — Admin API: ayarlar (not, ücret, kontenjan), rezervasyon listesi, Excel export.
JWT ile korumalı.
"""
import io
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from openpyxl import Workbook
from openpyxl.utils import get_column_letter

from auth import get_current_admin
from database import get_db

router = APIRouter(prefix="/api/admin", tags=["admin"])


class SettingsUpdate(BaseModel):
    site_note: Optional[str] = None
    fee_per_person: Optional[float] = None


class CapacityUpdate(BaseModel):
    category: str = Field(..., pattern="^(bay|bayan|cocuk)$")
    max_capacity: int = Field(..., ge=0)


@router.get("/settings")
def get_settings(admin: dict = Depends(get_current_admin)):
    with get_db() as conn:
        rows = conn.execute("SELECT key, value FROM settings").fetchall()
    out = {}
    for r in rows:
        out[r["key"]] = r["value"]
    fee = out.get("fee_per_person", "50")
    try:
        out["fee_per_person"] = float(fee)
    except Exception:
        out["fee_per_person"] = 50.0
    return out


@router.put("/settings")
def update_settings(body: SettingsUpdate, admin: dict = Depends(get_current_admin)):
    with get_db() as conn:
        if body.site_note is not None:
            conn.execute(
                "INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value=?, updated_at=datetime('now')",
                ("site_note", body.site_note, body.site_note),
            )
        if body.fee_per_person is not None:
            conn.execute(
                "INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value=?, updated_at=datetime('now')",
                ("fee_per_person", str(body.fee_per_person), str(body.fee_per_person)),
            )
    return {"ok": True}


@router.get("/capacity")
def get_capacity(admin: dict = Depends(get_current_admin)):
    with get_db() as conn:
        rows = conn.execute(
            "SELECT category, max_capacity, current_count FROM capacity"
        ).fetchall()
    return [dict(r) for r in rows]


@router.put("/capacity")
def update_capacity(body: CapacityUpdate, admin: dict = Depends(get_current_admin)):
    with get_db() as conn:
        cur = conn.execute(
            "SELECT current_count FROM capacity WHERE category = ?", (body.category,)
        ).fetchone()
        if cur and cur["current_count"] > body.max_capacity:
            raise HTTPException(400, "Mevcut doluluk, yeni kapasiteden büyük olamaz.")
        conn.execute(
            """INSERT INTO capacity (category, max_capacity, updated_at)
               VALUES (?, ?, datetime('now'))
               ON CONFLICT(category) DO UPDATE SET max_capacity=?, updated_at=datetime('now')""",
            (body.category, body.max_capacity, body.max_capacity),
        )
    return {"ok": True}


@router.get("/reservations")
def list_reservations(admin: dict = Depends(get_current_admin)):
    with get_db() as conn:
        rows = conn.execute(
            """SELECT id, contact_name, contact_phone, contact_email,
                      count_bay, count_bayan, count_cocuk, total_amount, status, created_at, note
               FROM reservations ORDER BY created_at DESC"""
        ).fetchall()
        out = []
        for r in rows:
            res = dict(r)
            members = conn.execute(
                "SELECT first_name, last_name, gender, birth_year, role FROM family_members WHERE reservation_id = ? ORDER BY id",
                (r["id"],),
            ).fetchall()
            res["members"] = [dict(m) for m in members]
            out.append(res)
    return out


@router.put("/reservations/{id}/approve")
def approve_reservation(id: int, admin: dict = Depends(get_current_admin)):
    with get_db() as conn:
        r = conn.execute("SELECT id, status, count_bay, count_bayan, count_cocuk FROM reservations WHERE id = ?", (id,)).fetchone()
        if not r:
            raise HTTPException(404, "Rezervasyon bulunamadı")
        if r["status"] != "pending":
            raise HTTPException(400, "Sadece bekleyen rezervasyon onaylanabilir")
        conn.execute(
            "UPDATE reservations SET status='approved', approved_at=datetime('now'), approved_by=? WHERE id=?",
            (admin.get("sub") or admin.get("id"), id),
        )
    return {"ok": True}


@router.put("/reservations/{id}/reject")
def reject_reservation(id: int, admin: dict = Depends(get_current_admin)):
    with get_db() as conn:
        r = conn.execute("SELECT id, status, count_bay, count_bayan, count_cocuk FROM reservations WHERE id = ?", (id,)).fetchone()
        if not r:
            raise HTTPException(404, "Rezervasyon bulunamadı")
        if r["status"] != "pending":
            raise HTTPException(400, "Sadece bekleyen rezervasyon reddedilebilir")
        conn.execute("UPDATE reservations SET status='rejected' WHERE id=?", (id,))
        # Kontenjanı geri al
        for cat, n in [("bay", r["count_bay"]), ("bayan", r["count_bayan"]), ("cocuk", r["count_cocuk"])]:
            if n > 0:
                conn.execute(
                    "UPDATE capacity SET current_count = max(0, current_count - ?), updated_at=datetime('now') WHERE category=?",
                    (n, cat),
                )
    return {"ok": True}


@router.put("/reservations/{id}/note")
def set_reservation_note(id: int, body: dict, admin: dict = Depends(get_current_admin)):
    note = body.get("note", "")
    with get_db() as conn:
        conn.execute("UPDATE reservations SET note=? WHERE id=?", (note, id))
        if conn.total_changes == 0:
            raise HTTPException(404, "Rezervasyon bulunamadı")
    return {"ok": True}


@router.get("/reservations/export")
def export_reservations_excel(admin: dict = Depends(get_current_admin)):
    """Rezervasyonları Excel (.xlsx) olarak indir."""
    wb = Workbook()
    ws = wb.active
    ws.title = "Rezervasyonlar"

    headers = [
        "ID", "İletişim Adı", "Telefon", "E-posta", "Bay", "Bayan", "Çocuk",
        "Toplam Tutar (TL)", "Durum", "Tarih", "Not",
        "Katılımcılar (Ad Soyad, Cinsiyet, Doğum Yılı, Konum)"
    ]
    for col, h in enumerate(headers, 1):
        ws.cell(row=1, column=col, value=h)

    with get_db() as conn:
        rows = conn.execute(
            """SELECT id, contact_name, contact_phone, contact_email,
                      count_bay, count_bayan, count_cocuk, total_amount, status, created_at, note
               FROM reservations ORDER BY created_at DESC"""
        ).fetchall()
        for row_idx, r in enumerate(rows, 2):
            members = conn.execute(
                "SELECT first_name, last_name, gender, birth_year, role FROM family_members WHERE reservation_id = ? ORDER BY id",
                (r["id"],),
            ).fetchall()
            members_str = "; ".join(
                f"{m['first_name']} {m['last_name']} ({m['gender']}, {m['birth_year'] or '–'}, {m['role']})"
                for m in members
            )
            ws.cell(row=row_idx, column=1, value=r["id"])
            ws.cell(row=row_idx, column=2, value=r["contact_name"] or "")
            ws.cell(row=row_idx, column=3, value=r["contact_phone"] or "")
            ws.cell(row=row_idx, column=4, value=r["contact_email"] or "")
            ws.cell(row=row_idx, column=5, value=r["count_bay"] or 0)
            ws.cell(row=row_idx, column=6, value=r["count_bayan"] or 0)
            ws.cell(row=row_idx, column=7, value=r["count_cocuk"] or 0)
            ws.cell(row=row_idx, column=8, value=float(r["total_amount"] or 0))
            ws.cell(row=row_idx, column=9, value=r["status"] or "")
            ws.cell(row=row_idx, column=10, value=r["created_at"] or "")
            ws.cell(row=row_idx, column=11, value=(r["note"] or "").strip())
            ws.cell(row=row_idx, column=12, value=members_str)

    for col in range(1, len(headers) + 1):
        ws.column_dimensions[get_column_letter(col)].width = max(12, min(40, len(str(headers[col - 1])) + 2))

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=rezervasyonlar.xlsx"},
    )
