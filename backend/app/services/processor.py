
import json

from app.database import get_connection
from app.services.normalizer import normalize_log


def process_uploaded_file(upload_id):
    connection = get_connection()

    try:
        cursor = connection.cursor()

        # Fetch original log records
        raw_logs = cursor.execute(
            """
            SELECT id, raw_record
            FROM raw_logs
            WHERE uploaded_file_id = ?
            """,
            (upload_id,)
        ).fetchall()

        if not raw_logs:
            return {
                "message": "No raw log records found",
                "upload_id": upload_id
            }

        # Initialize processing counters
        successful = 0
        partial = 0
        failed = 0

        for log in raw_logs:

            # Normalize the original record
            result = normalize_log(log["raw_record"])

            # Count records by processing status
            if result["processing_status"] == "success":
                successful += 1
            elif result["processing_status"] == "partial":
                partial += 1
            else:
                failed += 1

            # Preserve the complete normalized structure as JSON
            normalized_data = json.dumps(result)

            # Save normalized fields into SQLite
            cursor.execute(
                """
                INSERT INTO normalized_events (
                    raw_log_id,
                    timestamp,
                    source_ip,
                    destination_ip,
                    source_port,
                    destination_port,
                    protocol,
                    action,
                    severity,
                    vendor,
                    processing_status,
                    normalized_data
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)

                ON CONFLICT(raw_log_id) DO UPDATE SET
                    timestamp = excluded.timestamp,
                    source_ip = excluded.source_ip,
                    destination_ip = excluded.destination_ip,
                    source_port = excluded.source_port,
                    destination_port = excluded.destination_port,
                    protocol = excluded.protocol,
                    action = excluded.action,
                    severity = excluded.severity,
                    vendor = excluded.vendor,
                    processing_status = excluded.processing_status,
                    normalized_data = excluded.normalized_data
                """,
                (
                    log["id"],
                    result["timestamp"],
                    result["source_ip"],
                    result["destination_ip"],
                    result["source_port"],
                    result["destination_port"],
                    result["protocol"],
                    result["action"],
                    result["severity"],
                    result["vendor"],
                    result["processing_status"],
                    normalized_data
                )
            )

        # Update upload statistics
        cursor.execute(
            """
            UPDATE uploaded_files
            SET processing_status = ?,
                successful_records = ?,
                partial_records = ?,
                failed_records = ?
            WHERE id = ?
            """,
            (
                "processed",
                successful,
                partial,
                failed,
                upload_id
            )
        )

        connection.commit()

        # Return processing summary
        return {
            "message": "Log processing completed",
            "upload_id": upload_id,
            "total_records": len(raw_logs),
            "successful_records": successful,
            "partial_records": partial,
            "failed_records": failed
        }

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()
