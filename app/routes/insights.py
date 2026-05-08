import asyncio
from fastapi import APIRouter, HTTPException
from app.utils.state import get_session
from app.services.ai_service import generate_insights

router = APIRouter()

@router.post("/insights")
async def insights(session_id: str):
    session = get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found. Please upload a file first.")
    if not session.get("analysis"):
        raise HTTPException(status_code=400, detail="No analysis found. Please run the analysis first.")

    try:
        analysis = session["analysis"]
        result = await asyncio.to_thread(generate_insights, analysis["summary"], analysis["anomalies"])
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate insights: {str(e)}")

    return result
