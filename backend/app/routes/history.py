
from fastapi import APIRouter, HTTPException

from app.database import get_connection
from app.services.processor import process_uploaded_file

router = APIRouter()


@router.get("/history")
def get_upload_history():
    connection = get_connection()

    try:
        cursor = connection.cursor()

        uploads = cursor.execute("""
            SELECT
                id,
                filename,
                file_type,
                file_size,
                upload_timestamp,
                processing_status,
                total_records,
                successful_records,
                failed_records,
                file_hash
            FROM uploaded_files
            ORDER BY id DESC
        """).fetchall()

        return {
            "total_uploads": len(uploads),
            "uploads": [dict(upload) for upload in uploads]
        }

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve upload history."
        )

    finally:
        connection.close()


@router.post("/history/{upload_id}/reprocess")
def reprocess_upload(upload_id: int):

    connection = get_connection()

    try:
        cursor = connection.cursor()

        upload = cursor.execute(
            """
            SELECT id, filename
            FROM uploaded_files
            WHERE id = ?
            """,
            (upload_id,)
        ).fetchone()

        if upload is None:
            raise HTTPException(
                status_code=404,
                detail="Uploaded file not found."
            )

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Could not verify uploaded file."
        )

    finally:
        connection.close()

    try:
        result = process_uploaded_file(upload_id)
        return result

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Could not reprocess uploaded file."
        )


@router.delete("/history/{upload_id}")
def delete_uploaded_file(upload_id: int):

    connection = get_connection()

    try:
        cursor = connection.cursor()

        # Check whether the upload exists
        upload = cursor.execute(
            """
            SELECT id, filename
            FROM uploaded_files
            WHERE id = ?
            """,
            (upload_id,)
        ).fetchone()

        if upload is None:
            raise HTTPException(
                status_code=404,
                detail="Uploaded file not found."
            )

        filename = upload["filename"]

        # Delete normalized events linked to this upload
        cursor.execute(
            """
            DELETE FROM normalized_events
            WHERE raw_log_id IN (
                SELECT id
                FROM raw_logs
                WHERE uploaded_file_id = ?
            )
            """,
            (upload_id,)
        )

        # Delete original raw log records
        cursor.execute(
            """
            DELETE FROM raw_logs
            WHERE uploaded_file_id = ?
            """,
            (upload_id,)
        )

        # Delete upload history record
        cursor.execute(
            """
            DELETE FROM uploaded_files
            WHERE id = ?
            """,
            (upload_id,)
        )

        connection.commit()

        return {
            "message": "Uploaded file deleted successfully.",
            "upload_id": upload_id,
            "filename": filename
        }

    except HTTPException:
        connection.rollback()
        raise

    except Exception:
        connection.rollback()

        raise HTTPException(
            status_code=500,
            detail="Could not delete uploaded file."
        )

    finally:
        connection.close()


@router.post("/history/reset-demo-database")
def reset_demo_database():

    connection = get_connection()

    try:
        cursor = connection.cursor()

        # Remove normalized events first
        cursor.execute("DELETE FROM normalized_events")

        # Remove original raw log records
        cursor.execute("DELETE FROM raw_logs")

        # Remove uploaded file history
        cursor.execute("DELETE FROM uploaded_files")

        # Reset SQLite auto-increment counters
        cursor.execute("""
            DELETE FROM sqlite_sequence
            WHERE name IN (
                'uploaded_files',
                'raw_logs',
                'normalized_events'
            )
        """)

        connection.commit()

        return {
            "message": "Demo database reset successfully.",
            "uploaded_files": 0,
            "raw_records": 0,
            "normalized_events": 0
        }

    except Exception:
        connection.rollback()

        raise HTTPException(
            status_code=500,
            detail="Could not reset demo database."
        )

    finally:
        connection.close()

