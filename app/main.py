from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from app.routes import upload, analyze, insights, chat, simulate, preview, export, filter, report

BASE_DIR = Path(__file__).resolve().parent.parent
STATIC_DIR = BASE_DIR / "static"

app = FastAPI(title="AI Data Intelligence Engine")

app.include_router(upload.router)
app.include_router(preview.router)
app.include_router(analyze.router)
app.include_router(insights.router)
app.include_router(chat.router)
app.include_router(simulate.router)
app.include_router(export.router)
app.include_router(filter.router)
app.include_router(report.router)

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

@app.get("/")
def root():
    return FileResponse(STATIC_DIR / "index.html")
