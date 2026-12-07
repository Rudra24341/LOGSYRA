
import json
import re


def get_field(data, *names):
    """Find a field using alternative column/key names."""
    for name in names:
        for key, value in data.items():
            if key.lower() == name.lower() and value not in (None, ""):
                return value
    return None


def normalize_port(value):
    """Convert port values into integers safely."""
    if value is None or value == "":
        return None

    try:
        # Avoid silently truncating decimal values.
        if isinstance(value, float) and not value.is_integer():
            return None

        return int(value)

    except (ValueError, TypeError, OverflowError):
        return None


def normalize_log(raw_record):
    """
    Convert TXT, JSON and CSV-derived records
    into LOGSYRA's universal structure.
    """

    raw_record = raw_record.strip()

    # Try structured JSON/CSV-derived record first
    try:
        data = json.loads(raw_record)

        if isinstance(data, dict):
            timestamp = get_field(
                data, "timestamp", "time", "datetime", "@timestamp"
            )

            severity = get_field(
                data, "severity", "level", "log_level", "priority"
            )

            source_ip = get_field(
                data, "source_ip", "src_ip", "src"
            )

            destination_ip = get_field(
                data, "destination_ip", "dest_ip", "dst"
            )

            source_port = normalize_port(get_field(
                data, "source_port", "src_port"
            ))

            destination_port = normalize_port(get_field(
                data, "destination_port", "dest_port", "dst_port"
            ))

            protocol = get_field(
                data, "protocol", "proto"
            )

            action = get_field(
                data, "action", "event_action"
            )

            vendor = get_field(
                data, "vendor", "device", "manufacturer"
            )

            message = get_field(
                data, "message", "msg", "description", "event"
            )

            if not message:
                message = raw_record

            result = {
                "timestamp": timestamp,
                "severity": str(severity).upper() if severity else "UNKNOWN",
                "source_ip": source_ip,
                "destination_ip": destination_ip,
                "source_port": source_port,
                "destination_port": destination_port,
                "protocol": protocol,
                "action": action,
                "vendor": vendor,
                "message": message,
                "processing_status": "success"
            }

            # Mark records with missing important fields as partial
            if not timestamp or not severity:
                result["processing_status"] = "partial"

            return result

    except (json.JSONDecodeError, TypeError):
        pass

    # Existing plain-text log parser
    pattern = (
        r"^(?P<timestamp>\d{4}-\d{2}-\d{2} "
        r"\d{2}:\d{2}:\d{2}) "
        r"(?P<severity>INFO|WARNING|ERROR|DEBUG|CRITICAL) "
        r"(?P<message>.*)$"
    )

    match = re.match(pattern, raw_record, re.IGNORECASE)

    if match:
        data = match.groupdict()

        return {
            "timestamp": data["timestamp"],
            "severity": data["severity"].upper(),
            "source_ip": None,
            "destination_ip": None,
            "source_port": None,
            "destination_port": None,
            "protocol": None,
            "action": None,
            "vendor": None,
            "message": data["message"],
            "processing_status": "success"
        }

    return {
        "timestamp": None,
        "severity": "UNKNOWN",
        "source_ip": None,
        "destination_ip": None,
        "source_port": None,
        "destination_port": None,
        "protocol": None,
        "action": None,
        "vendor": None,
        "message": raw_record,
        "processing_status": "partial"
    }
