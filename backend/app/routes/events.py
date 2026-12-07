
import json

from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from app.database import get_connection

router = APIRouter()


@router.get("/events")
def get_events():
    connection = get_connection()

    try:
        cursor = connection.cursor()

        events = cursor.execute("""
            SELECT
                normalized_events.id,
                normalized_events.timestamp,
                normalized_events.severity,
                normalized_events.processing_status,
                normalized_events.normalized_data,
                raw_logs.raw_record,
                uploaded_files.filename
            FROM normalized_events
            JOIN raw_logs
                ON normalized_events.raw_log_id = raw_logs.id
            JOIN uploaded_files
                ON raw_logs.uploaded_file_id = uploaded_files.id
            ORDER BY normalized_events.id DESC
        """).fetchall()

        return {
            "total_events": len(events),
            "events": [dict(event) for event in events]
        }

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve events."
        )

    finally:
        connection.close()


@router.get("/events/export")
def export_normalized_events():
    connection = get_connection()

    try:
        cursor = connection.cursor()

        events = cursor.execute("""
            SELECT
                normalized_events.id,
                normalized_events.normalized_data,
                uploaded_files.filename
            FROM normalized_events
            JOIN raw_logs
                ON normalized_events.raw_log_id = raw_logs.id
            JOIN uploaded_files
                ON raw_logs.uploaded_file_id = uploaded_files.id
            ORDER BY normalized_events.id ASC
        """).fetchall()

        universal_events = []

        for event in events:
            normalized_data = json.loads(event["normalized_data"])

            universal_events.append({
                "event_id": event["id"],
                "source_file": event["filename"],
                "normalized_event": normalized_data
            })

        export_data = {
            "format": "LOGSYRA Universal JSON",
            "total_records": len(universal_events),
            "events": universal_events
        }

        json_content = json.dumps(
            export_data,
            indent=4,
            ensure_ascii=False
        )

        return Response(
            content=json_content,
            media_type="application/json",
            headers={
                "Content-Disposition":
                    'attachment; filename="LOGSYRA_Normalized_Logs.json"'
            }
        )

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Could not export normalized events."
        )

    finally:
        connection.close()
