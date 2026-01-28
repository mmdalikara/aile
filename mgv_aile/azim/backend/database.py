"""
AZIM — SQLite veritabanı bağlantısı ve tablo kurulumu.
"""
import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path

DB_DIR = Path(__file__).resolve().parent
DB_PATH = DB_DIR / "azim.db"


def get_connection():
    return sqlite3.connect(DB_PATH)


@contextmanager
def get_db():
    conn = get_connection()
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db():
    """Tabloları ve varsayılan ayarları oluştur."""
    os.environ.setdefault("ADMIN_USERNAME", "nakabre")
    os.environ.setdefault("ADMIN_PASSWORD", "Erbakan1453")
    import bcrypt

    with get_db() as conn:
        c = conn.cursor()

        # Admins
        c.execute("""
            CREATE TABLE IF NOT EXISTS admins (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                created_at TEXT DEFAULT (datetime('now'))
            )
        """)

        # Site ayarları (ücret, not vb.)
        c.execute("""
            CREATE TABLE IF NOT EXISTS settings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                key TEXT UNIQUE NOT NULL,
                value TEXT NOT NULL,
                updated_at TEXT DEFAULT (datetime('now'))
            )
        """)

        # Kontenjan: bay, bayan, cocuk
        c.execute("""
            CREATE TABLE IF NOT EXISTS capacity (
                category TEXT PRIMARY KEY,
                max_capacity INTEGER NOT NULL DEFAULT 0,
                current_count INTEGER NOT NULL DEFAULT 0,
                updated_at TEXT DEFAULT (datetime('now'))
            )
        """)

        # Rezervasyonlar (dekont yok)
        c.execute("""
            CREATE TABLE IF NOT EXISTS reservations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                contact_name TEXT NOT NULL,
                contact_phone TEXT NOT NULL,
                contact_email TEXT,
                count_bay INTEGER NOT NULL DEFAULT 0,
                count_bayan INTEGER NOT NULL DEFAULT 0,
                count_cocuk INTEGER NOT NULL DEFAULT 0,
                total_amount REAL NOT NULL DEFAULT 0,
                status TEXT NOT NULL DEFAULT 'pending',
                note TEXT,
                created_at TEXT DEFAULT (datetime('now')),
                approved_at TEXT,
                approved_by INTEGER,
                FOREIGN KEY (approved_by) REFERENCES admins(id)
            )
        """)

        # Aile üyeleri — her fert: ad, soyad, cinsiyet, doğum yılı, ailedeki konum (anne/baba/çocuk/diğer)
        c.execute("""
            CREATE TABLE IF NOT EXISTS family_members (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                reservation_id INTEGER NOT NULL,
                first_name TEXT NOT NULL,
                last_name TEXT NOT NULL,
                gender TEXT NOT NULL,
                birth_year INTEGER,
                role TEXT NOT NULL,
                created_at TEXT DEFAULT (datetime('now')),
                FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE CASCADE
            )
        """)

        # Varsayılan admin — yoksa ekle; varsa şifreyi bcrypt ile güncelle (eski hash uyumsuzluğunu önler)
        uname = os.environ.get("ADMIN_USERNAME", "nakabre")
        pw = (os.environ.get("ADMIN_PASSWORD", "Erbakan1453") or "")[:72]
        h = bcrypt.hashpw(pw.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")
        c.execute("SELECT id FROM admins WHERE username = ?", (uname,))
        if c.fetchone() is None:
            c.execute("INSERT INTO admins (username, password) VALUES (?, ?)", (uname, h))
        else:
            c.execute("UPDATE admins SET password = ? WHERE username = ?", (h, uname))

        # Varsayılan ayarlar
        default_note = """Aile çalışmalarında hızlı bilgilendirme almak için https://chat.whatsapp.com/Hel1VWiVwXi7mbzXeI8IQO?mode=gi_t linki ile MGV Aile Grubumuza katılabilirsiniz.

Çalışmaya katkı sağlamak için aşağıdaki hesaba gönderebilirsiniz.
ANADOLU GENÇLİK DERNEĞİ KONYA ŞUBESİ
TR08 0020 5000 0937 3004 8000 01"""
        defaults = [
            ("site_note", default_note),
            ("fee_per_person", "200"),
        ]
        for k, v in defaults:
            c.execute("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)", (k, v))

        # Kontenjan varsayılanları: bay 100, bayan 100, çocuk 200
        cap_defaults = [("bay", 100), ("bayan", 100), ("cocuk", 200)]
        for cat, mx in cap_defaults:
            c.execute(
                "INSERT OR IGNORE INTO capacity (category, max_capacity) VALUES (?, ?)",
                (cat, mx)
            )
