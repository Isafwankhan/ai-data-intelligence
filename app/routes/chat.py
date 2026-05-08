import asyncio
from fastapi import APIRouter, HTTPException
from app.utils.state import get_session, save_history
from app.services.ai_service import chat_with_data

router = APIRouter()

@router.post("/chat")
async def chat(session_id: str, message: str):
    session = get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found. Please upload a file first.")
    if not session.get("analysis"):
        raise HTTPException(status_code=400, detail="No analysis found. Please run the analysis first.")

    history = session["history"]
    history.append(message)

    try:
        reply = await asyncio.to_thread(chat_with_data, session["analysis"], history)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chat failed: {str(e)}")

    history.append(reply)
    save_history(session_id, history)
    return reply
