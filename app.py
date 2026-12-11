"""
Андрей Бѣлый — страница поэта: FastAPI + SQLite + WebSocket.

Запуск:
    pip install fastapi "uvicorn[standard]"
    python -m uvicorn app:app --host 0.0.0.0 --port 8000

Туннель Cloudflare:
    cloudflared tunnel --url http://localhost:8000
"""

import json
import sqlite3
from contextlib import closing, asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "belyi.db"

TYPES = {"verse", "diary", "poster"}

# Начальные записи — те самые, что раньше сидели в SEED_POSTS на фронте
SEED_POSTS = [
    ("verse", "1909-03-01", "history", 7,
     "Русь моя, жизнь моя, вмѣстѣ ль намъ отмучиться?\n\n — «Отчаяніе», сборникъ «Пепелъ», 1909"),
    ("verse", "1908-05-01", "history", 9,
     "Мой стихъ, до тебя долетевшій,\nумретъ на твоихъ губахъ…\n\n— «Разувереніе», 1908"),
    ("verse", "1909-01-15", "history", 4,
     "Въ поляхъ гуляетъ грусть — печаль\nОтъ селъ, гдѣ дьякъ, учитель, дьячокъ…\n\n— изъ сборника «Пепелъ», 1909"),
    ("diary", "1905-11-02", "history", 6,
     "Вчера на «Башнѣ» у Вячеслава Иванова читалъ новыя строки. Спорили до третьяго часа "
     "ночи о томъ, чемъ долженъ быть стихъ: громомъ или тишиной. Утромъ рѣшилъ: тишиной, "
     "изъ которой прорастаетъ громъ."),
    ("diary", "1901-09-12", "history", 3,
     "Мистеріи близко. Мы вѣримъ, что искусство способно преображать миръ: стихи, музыка, "
     "живопись — грани одного Слова. Сегодня началъ замышлять «Сѣверную симфонію»."),
    ("poster", "1910-02-20", "history", 5,
     "Литературный вечеръ.\n\nЧитаю «Пепелъ» и новыя стихотворенія.\n"
     "Москва, залъ Тенишевскаго училища.\nНачало въ 19:00. Входъ по пригласительнымъ."),
]


def init_db():
    with closing(sqlite3.connect(DB_PATH)) as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS posts (
                id     INTEGER PRIMARY KEY AUTOINCREMENT,
                type   TEXT NOT NULL,
                date   TEXT NOT NULL,
                author TEXT NOT NULL DEFAULT 'self',
                likes  INTEGER NOT NULL DEFAULT 0,
                text   TEXT NOT NULL
            )
        """)
        if conn.execute("SELECT COUNT(*) FROM posts").fetchone()[0] == 0:
            conn.executemany(
                "INSERT INTO posts (type, date, author, likes, text) VALUES (?, ?, ?, ?, ?)",
                SEED_POSTS,
            )
        conn.commit()


def row_to_post(row: sqlite3.Row) -> dict:
    """type из БД отдаём фронту как rubric — так ждёт script.js."""
    return {
        "id": row["id"],
        "rubric": row["type"],
        "date": row["date"],
        "author": row["author"],
        "likes": row["likes"],
        "text": row["text"],
    }


class Hub:
    """Все открытые WebSocket-соединения."""

    def __init__(self):
        self.clients = set()

    async def connect(self, ws: WebSocket):
        await ws.accept()
        self.clients.add(ws)

    def disconnect(self, ws: WebSocket):
        self.clients.discard(ws)

    async def broadcast(self, message: str):
        for ws in list(self.clients):
            try:
                await ws.send_text(message)
            except Exception:
                self.clients.discard(ws)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(lifespan=lifespan)
hub = Hub()


class PostIn(BaseModel):
    rubric: str
    text: str


class LikeIn(BaseModel):
    liked: bool


async def notify():
    await hub.broadcast(json.dumps({"type": "refresh"}))


@app.get("/api/posts")
async def list_posts():
    with closing(sqlite3.connect(DB_PATH)) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute("SELECT * FROM posts").fetchall()
    return [row_to_post(r) for r in rows]


@app.post("/api/posts", status_code=201)
async def create_post(data: PostIn):
    if data.rubric not in TYPES:
        raise HTTPException(400, "Неизвестная рубрика")
    text = data.text.strip()
    if not text:
        raise HTTPException(400, "Пустая запись")
    with closing(sqlite3.connect(DB_PATH)) as conn:
        conn.row_factory = sqlite3.Row
        cur = conn.execute(
            "INSERT INTO posts (type, date, author, likes, text) VALUES (?, ?, ?, ?, ?)",
            (data.rubric, datetime.now(timezone.utc).isoformat(), "self", 0, text),
        )
        row = conn.execute("SELECT * FROM posts WHERE id = ?", (cur.lastrowid,)).fetchone()
        conn.commit()
    await notify()
    return row_to_post(row)


@app.delete("/api/posts/{post_id}")
async def delete_post(post_id: int):
    with closing(sqlite3.connect(DB_PATH)) as conn:
        row = conn.execute("SELECT author FROM posts WHERE id = ?", (post_id,)).fetchone()
        if row is None:
            raise HTTPException(404, "Запись не найдена")
        if row["author"] != "self":
            raise HTTPException(403, "Исторические записи удалить нельзя")
        conn.execute("DELETE FROM posts WHERE id = ?", (post_id,))
        conn.commit()
    await notify()
    return {"ok": True}


@app.post("/api/posts/{post_id}/like")
async def like_post(post_id: int, data: LikeIn):
    with closing(sqlite3.connect(DB_PATH)) as conn:
        row = conn.execute("SELECT likes FROM posts WHERE id = ?", (post_id,)).fetchone()
        if row is None:
            raise HTTPException(404, "Запись не найдена")
        likes = max(0, row["likes"] + (1 if data.liked else -1))
        conn.execute("UPDATE posts SET likes = ? WHERE id = ?", (likes, post_id))
        conn.commit()
    await notify()
    return {"likes": likes}


@app.websocket("/ws")
async def ws_endpoint(ws: WebSocket):
    await hub.connect(ws)
    try:
        while True:
            await ws.receive_text()
    except WebSocketDisconnect:
        hub.disconnect(ws)


# Статику монтируем последним: /api и /ws имеют приоритет
app.mount("/", StaticFiles(directory=BASE_DIR, html=True), name="site")
