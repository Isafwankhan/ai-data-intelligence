import json
import pickle
import sqlite3
from pathlib import Path

from fastapi.encoders import jsonable_encoder

BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = BASE_DIR / "sessions.db"

def _conn():
    con = sqlite3.connect(DB_PATH)
    con.execute("""
        CREATE TABLE IF NOT EXISTS sessions (
            session_id TEXT PRIMARY KEY,
            data       BLOB,
            analysis   TEXT,
            history    TEXT,
            filename   TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)
    con.commit()
    return con


def create_session(session_id: str, filename: str = ""):
    con = _conn()
    con.execute("""
        INSERT INTO sessions (session_id, data, analysis, history, filename)
        VALUES (?, NULL, NULL, '[]', ?)
        ON CONFLICT(session_id) DO UPDATE SET
            data=NULL, analysis=NULL, history='[]',
            filename=excluded.filename,
            updated_at=CURRENT_TIMESTAMP
    """, (session_id, filename))
    con.commit()
    con.close()


def get_session(session_id: str):
    con = _conn()
    row = con.execute(
        "SELECT data, analysis, history, filename FROM sessions WHERE session_id=?",
        (session_id,)
    ).fetchone()
    con.close()
    if not row:
        return None
    data     = pickle.loads(row[0]) if row[0] else None
    analysis = json.loads(row[1])   if row[1] else None
    history  = json.loads(row[2])   if row[2] else []
    return {
        "data":     data,
        "analysis": analysis,
        "history":  history,
        "filename": row[3] or ""
    }


def save_data(session_id: str, df):
    con = _conn()
    con.execute(
        "UPDATE sessions SET data=?, updated_at=CURRENT_TIMESTAMP WHERE session_id=?",
        (pickle.dumps(df), session_id)
    )
    con.commit()
    con.close()


def save_analysis(session_id: str, analysis: dict):
    con = _conn()
    con.execute(
        "UPDATE sessions SET analysis=?, updated_at=CURRENT_TIMESTAMP WHERE session_id=?",
        (json.dumps(jsonable_encoder(analysis)), session_id)
    )
    con.commit()
    con.close()


def save_history(session_id: str, history: list):
    con = _conn()
    con.execute(
        "UPDATE sessions SET history=?, updated_at=CURRENT_TIMESTAMP WHERE session_id=?",
        (json.dumps(jsonable_encoder(history)), session_id)
    )
    con.commit()
    con.close()


def list_sessions():
    con = _conn()
    rows = con.execute(
        "SELECT session_id, filename, updated_at FROM sessions ORDER BY updated_at DESC"
    ).fetchall()
    con.close()
    return [{"session_id": r[0], "filename": r[1], "updated_at": r[2]} for r in rows]
