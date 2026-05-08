from fastapi import APIRouter, UploadFile, Form, File, HTTPException
from app.services.parser import parse_file
from app.utils.validation import validate_file
from app.utils.state import create_session, save_data

router = APIRouter()

@router.post("/upload")
async def upload(file: UploadFile = File(...), session_id: str = Form(...)):
    try:
        validate_file(file.filename)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    try:
        contents = await file.read()
        df = parse_file(contents, file.filename)
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Could not parse file: {str(e)}")

    create_session(session_id, filename=file.filename)
    save_data(session_id, df)

    return {"message": "File uploaded successfully", "rows": len(df), "columns": list(df.columns)}
