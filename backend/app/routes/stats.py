
from fastapi import APIRouter, HTTPException
from app.database import get_connection

router = APIRouter()


@router.get("/stats")
def get_stats():
    connection = get_connection()

    try:
        cursor = connection.cursor()

        # Total uploaded files
        total_files = cursor.execute("""
            SELECT COUNT(*)
            FROM uploaded_files
        """).fetchone()[0]

        # Total records that have been normalized
        processed_records = cursor.execute("""
            SELECT COUNT(*)
            FROM normalized_events
        """).fetchone()[0]

        # Successfully normalized records
        successful_records = cursor.execute("""
            SELECT COALESCE(SUM(successful_records), 0)
            FROM uploaded_files
        """).fetchone()[0]

        # Partially normalized records
        partial_records = cursor.execute("""
            SELECT COALESCE(SUM(partial_records), 0)
            FROM uploaded_files
        """).fetchone()[0]

        # Completely failed records
        failed_records = cursor.execute("""
            SELECT COALESCE(SUM(failed_records), 0)
            FROM uploaded_files
        """).fetchone()[0]

        return {
            "total_uploaded_files": total_files,
            "processed_records": processed_records,
            "normalized_events": successful_records,
            "successful_records": successful_records,
            "partial_records": partial_records,
            "failed_records": failed_records
        }

    except Exception as error:
        print("LOGSYRA STATS ERROR:", repr(error))

        raise HTTPException(
            status_code=500,
            detail="Could not retrieve dashboard statistics."
        )

    finally:
        connection.close()
