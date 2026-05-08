import asyncio
from fastapi import APIRouter, HTTPException
from app.utils.state import get_session
from app.services.ai_service import translate_filter

router = APIRouter()

@router.post("/filter")
async def filter_data(session_id: str, query: str):
    session = get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found. Please upload a file first.")
    if session["data"] is None:
        raise HTTPException(status_code=400, detail="No data found. Please upload a file first.")

    df = session["data"]
    columns = list(df.columns)

    try:
        pandas_expr = await asyncio.to_thread(translate_filter, query, columns)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Could not translate query: {str(e)}")

    try:
        result = df.query(pandas_expr)
        if len(result) == 0:
            return {"expr": pandas_expr, "rows": [], "count": 0, "message": "No rows matched your filter."}
        rows = result.head(50).fillna("").astype(str).to_dict(orient="records")
        return {"expr": pandas_expr, "rows": rows, "count": len(result), "columns": columns}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Filter expression failed: {str(e)}. Try rephrasing your query.")
