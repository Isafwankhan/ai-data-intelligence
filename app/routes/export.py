import io
import csv
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from app.utils.state import get_session

router = APIRouter()

@router.get("/export")
def export(session_id: str):
    session = get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")
    if not session.get("analysis"):
        raise HTTPException(status_code=400, detail="No analysis found. Please run the analysis first.")

    analysis = session["analysis"]
    summary  = analysis["summary"]
    anomalies = analysis["anomalies"]

    buf = io.StringIO()
    writer = csv.writer(buf)

    # ── Dataset Summary ──
    writer.writerow(["DATASET SUMMARY"])
    writer.writerow(["Rows", summary["rows"]])
    writer.writerow(["Columns", len(summary["columns"])])
    writer.writerow(["Column Names", ", ".join(summary["columns"])])
    total_missing = sum(summary["missing"].values())
    writer.writerow(["Total Missing Values", total_missing])
    writer.writerow([])

    # ── Missing Values per Column ──
    writer.writerow(["MISSING VALUES PER COLUMN"])
    writer.writerow(["Column", "Missing Count"])
    for col, count in summary["missing"].items():
        if count > 0:
            writer.writerow([col, count])
    writer.writerow([])

    # ── Descriptive Statistics ──
    writer.writerow(["DESCRIPTIVE STATISTICS"])
    describe = summary.get("describe", {})
    if describe:
        stat_cols = list(describe.keys())
        stats     = list(describe[stat_cols[0]].keys()) if stat_cols else []
        writer.writerow(["Statistic"] + stat_cols)
        for stat in stats:
            row = [stat] + [
                round(describe[c].get(stat, 0), 4) if describe[c].get(stat) is not None else ""
                for c in stat_cols
            ]
            writer.writerow(row)
    writer.writerow([])

    # ── Anomalies ──
    writer.writerow(["ANOMALIES DETECTED"])
    writer.writerow(["Column", "Row Index", "Value", "Severity"])
    for a in anomalies:
        writer.writerow([a["column"], a["index"], a["value"], a["severity"]])
    writer.writerow([])

    buf.seek(0)
    filename = f"report_{session_id}.csv"
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )
