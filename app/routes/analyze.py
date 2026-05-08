from fastapi import APIRouter, HTTPException
from app.utils.state import get_session, save_analysis
from app.services.analyzer import analyze_data
from app.services.anomaly import detect_anomalies

router = APIRouter()

@router.post("/analyze")
def analyze(session_id: str):
    session = get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found. Please upload a file first.")
    if session["data"] is None:
        raise HTTPException(status_code=400, detail="No data found. Please upload a file first.")

    try:
        df = session["data"]
        summary, correlations = analyze_data(df)
        anomalies = detect_anomalies(df)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

    analysis = {"summary": summary, "correlations": correlations, "anomalies": anomalies}
    save_analysis(session_id, analysis)

    return analysis
