from fastapi import APIRouter, HTTPException
from app.utils.state import get_session
from app.services.simulation import simulate_change

router = APIRouter()

@router.post("/simulate")
def simulate(session_id: str, column: str, factor: float):
    session = get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found. Please upload a file first.")
    if session["data"] is None:
        raise HTTPException(status_code=400, detail="No data found. Please upload a file first.")
    if column not in session["data"].columns:
        raise HTTPException(status_code=400, detail=f"Column '{column}' not found. Available columns: {list(session['data'].columns)}")

    try:
        result = simulate_change(session["data"], column, factor)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Simulation failed: {str(e)}")

    return result
