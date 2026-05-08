from fastapi import APIRouter, HTTPException
from app.utils.state import get_session

router = APIRouter()

@router.get("/preview")
def preview(session_id: str):
    session = get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found. Please upload a file first.")
    if session["data"] is None:
        raise HTTPException(status_code=400, detail="No data found. Please upload a file first.")

    df = session["data"]
    sample = df.head(10)
    row_indexes = list(sample.index)

    col_types = {}
    for col in df.columns:
        dtype = str(df[col].dtype)
        if "int" in dtype or "float" in dtype:
            col_types[col] = "number"
        elif "datetime" in dtype:
            col_types[col] = "date"
        else:
            col_types[col] = "text"

    return {
        "columns": [str(c) for c in df.columns],
        "col_types": col_types,
        "rows": sample.fillna("").astype(str).to_dict(orient="records"),
        "row_indexes": row_indexes,
        "total_rows": len(df)
    }
