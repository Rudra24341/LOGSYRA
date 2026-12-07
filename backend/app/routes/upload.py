
import csv
import io
import json
import hashlib

from fastapi import APIRouter, UploadFile, File, HTTPException

from app.database import get_connection
from app.services.processor import process_uploaded_file

router = APIRouter()

ALLOWED_EXTENSIONS = {".json", ".csv", ".log", ".txt"}


def detect_file_format(text_content):
    """
    Detect JSON, CSV or plain-text log format
    by examining the uploaded file's content.
    """

    content = text_content.strip()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is empty."
        )

    # 1. Try JSON detection
    try:
        data = json.loads(content)

        if isinstance(data, dict):
            if not data:
                raise HTTPException(
                    status_code=400,
                    detail="JSON object cannot be empty."
                )
            return "json"

        if isinstance(data, list):
            if not data or not all(isinstance(item, dict) for item in data):
                raise HTTPException(
                    status_code=400,
                    detail="JSON must contain one or more objects."
                )
            return "json"

    except json.JSONDecodeError:
        pass

    # 2. Try CSV detection
    try:
        sample = content[:4096]

        dialect = csv.Sniffer().sniff(
            sample,
            delimiters=",;\t|"
        )

        reader = csv.reader(
            io.StringIO(content),
            dialect
        )

        rows = list(reader)

        if (
            len(rows) >= 2
            and len(rows[0]) >= 2
            and all(column.strip() for column in rows[0])
            and all(len(row) == len(rows[0]) for row in rows[1:])
        ):
            return "csv"

    except (csv.Error, ValueError):
        pass

    # 3. Otherwise treat it as plain-text logs
    return "txt"


def parse_uploaded_content(text_content, detected_format):
    """
    Convert detected file formats into individual records.
    """

    if detected_format == "txt":
        records = [
            line.strip()
            for line in text_content.splitlines()
            if line.strip()
        ]

    elif detected_format == "json":
        try:
            data = json.loads(text_content)

            if isinstance(data, dict):
                data = [data]

            if not isinstance(data, list) or not data:
                raise HTTPException(
                    status_code=400,
                    detail="JSON must contain an object or an array of objects."
                )

            if not all(isinstance(item, dict) for item in data):
                raise HTTPException(
                    status_code=400,
                    detail="JSON must contain only objects."
                )

            records = [
                json.dumps(item, ensure_ascii=False)
                for item in data
            ]

        except json.JSONDecodeError:
            raise HTTPException(
                status_code=400,
                detail="Invalid JSON file."
            )

    elif detected_format == "csv":
        try:
            sample = text_content[:4096]

            dialect = csv.Sniffer().sniff(
                sample,
                delimiters=",;\t|"
            )

            reader = csv.DictReader(
                io.StringIO(text_content),
                dialect=dialect
            )

            if not reader.fieldnames or len(reader.fieldnames) < 2:
                raise HTTPException(
                    status_code=400,
                    detail="CSV must contain at least two column headers."
                )

            records = [
                json.dumps(row, ensure_ascii=False)
                for row in reader
                if any(
                    value and value.strip()
                    for value in row.values()
                    if isinstance(value, str)
                )
            ]

        except csv.Error:
            raise HTTPException(
                status_code=400,
                detail="Invalid CSV file."
            )

    else:
        raise HTTPException(
            status_code=400,
            detail="Unsupported detected file format."
        )

    if not records:
        raise HTTPException(
            status_code=400,
            detail="No valid log records found in the file."
        )

    return records


@router.post("/upload")
async def upload_log(file: UploadFile = File(...)):

    filename = file.filename or ""

    extension = (
        "." + filename.rsplit(".", 1)[-1].lower()
        if "." in filename else ""
    )

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file extension."
        )

    content = await file.read()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is empty."
        )

    try:
        text_content = content.decode("utf-8-sig")

    except UnicodeDecodeError:
        raise HTTPException(
            status_code=400,
            detail="File must contain valid UTF-8 text."
        )

    # Automatically detect the actual content format
    detected_format = detect_file_format(text_content)

    # Parse records using the detected format
    records = parse_uploaded_content(
        text_content,
        detected_format
    )

    # Calculate original file hash
    file_hash = hashlib.sha256(content).hexdigest()

    connection = get_connection()

    try:
        cursor = connection.cursor()

        # Save uploaded file information
        cursor.execute("""
            INSERT INTO uploaded_files (
                filename,
                file_type,
                file_size,
                processing_status,
                total_records,
                successful_records,
                failed_records,
                file_hash
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            filename,
            detected_format,
            len(content),
            "uploaded",
            len(records),
            0,
            0,
            file_hash
        ))

        upload_id = cursor.lastrowid

        # Preserve original records and calculate individual hashes
        for record in records:

            record_hash = hashlib.sha256(
                record.encode("utf-8")
            ).hexdigest()

            cursor.execute("""
                INSERT INTO raw_logs (
                    uploaded_file_id,
                    raw_record,
                    record_hash
                )
                VALUES (?, ?, ?)
            """, (
                upload_id,
                record,
                record_hash
            ))

        connection.commit()

        # Process normalized records
        processing_result = process_uploaded_file(upload_id)

        return {
            "message": "File uploaded and processed successfully",
            "upload_id": upload_id,
            "filename": filename,
            "file_type": detected_format,
            "file_size": len(content),
            "total_records": len(records),
            "successful_records": processing_result["successful_records"],
            "partial_records": processing_result["partial_records"],
            "failed_records": processing_result["failed_records"],
            "sha256": file_hash
        }

    except HTTPException:
        connection.rollback()
        raise

    except Exception as error:
        connection.rollback()
        print("LOGSYRA UPLOAD ERROR:", repr(error))
        raise

    finally:
        connection.close()
