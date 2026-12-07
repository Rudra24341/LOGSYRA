import hashlib

from fastapi import APIRouter, HTTPException
from app.database import get_connection

router = APIRouter()


@router.get("/integrity")
def verify_integrity():
    connection = get_connection()

    try:
        cursor = connection.cursor()

        records = cursor.execute("""
            SELECT
                id,
                raw_record,
                record_hash
            FROM raw_logs
            ORDER BY id DESC
        """).fetchall()

        results = []

        for record in records:
            current_hash = hashlib.sha256(
                record["raw_record"].encode("utf-8")
            ).hexdigest()

            is_verified = current_hash == record["record_hash"]

            results.append({
                "id": record["id"],
                "raw_record": record["raw_record"],
                "stored_hash": record["record_hash"],
                "current_hash": current_hash,
                "status": "Verified" if is_verified else "Integrity Mismatch"
            })

        verified_count = sum(
            1 for record in results
            if record["status"] == "Verified"
        )

        return {
            "total_records": len(results),
            "verified_records": verified_count,
            "mismatched_records": len(results) - verified_count,
            "results": results
        }

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Integrity verification failed."
        )

    finally:
        connection.close()
