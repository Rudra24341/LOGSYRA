
import sqlite3
from pathlib import Path

# Database location: backend/logsyra.db
BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = BASE_DIR / "logsyra.db"


def get_connection():
    """Create and return a SQLite database connection."""

    connection = sqlite3.connect(DB_PATH)

    # Enable foreign key relationships
    connection.execute("PRAGMA foreign_keys = ON")

    # Return rows that can be accessed using column names
    connection.row_factory = sqlite3.Row

    return connection


def init_db():
    """Create LOGSYRA database tables if they don't exist."""

    connection = get_connection()

    try:
        cursor = connection.cursor()

        # TABLE 1: Uploaded Files
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS uploaded_files (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                filename TEXT NOT NULL,
                file_type TEXT,
                file_size INTEGER NOT NULL,
                upload_timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
                processing_status TEXT DEFAULT 'pending',
                total_records INTEGER DEFAULT 0,
                successful_records INTEGER DEFAULT 0,
                partial_records INTEGER DEFAULT 0,
                failed_records INTEGER DEFAULT 0,
                file_hash TEXT
            )
        """)


        # Add partial_records column to existing databases
        columns = [
            row["name"]
            for row in cursor.execute(
                "PRAGMA table_info(uploaded_files)"
            ).fetchall()
        ]

        if "partial_records" not in columns:
            cursor.execute("""
                ALTER TABLE uploaded_files
                ADD COLUMN partial_records INTEGER DEFAULT 0
            """)


        # TABLE 2: Original Raw Logs
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS raw_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                uploaded_file_id INTEGER NOT NULL,
                raw_record TEXT NOT NULL,
                record_hash TEXT NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,

                FOREIGN KEY (uploaded_file_id)
                REFERENCES uploaded_files(id)
                ON DELETE CASCADE
            )
        """)

        # TABLE 3: Normalized Events
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS normalized_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                raw_log_id INTEGER NOT NULL UNIQUE,
                timestamp TEXT,
                source_ip TEXT,
                destination_ip TEXT,
                source_port INTEGER,
                destination_port INTEGER,
                protocol TEXT,
                action TEXT,
                severity TEXT,
                vendor TEXT,
                processing_status TEXT DEFAULT 'success',
                normalized_data TEXT NOT NULL,

                FOREIGN KEY (raw_log_id)
                REFERENCES raw_logs(id)
                ON DELETE CASCADE
            )
        """)

        # Indexes for faster searching
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_source_ip
            ON normalized_events(source_ip)
        """)

        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_destination_ip
            ON normalized_events(destination_ip)
        """)

        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_action
            ON normalized_events(action)
        """)

        connection.commit()

        print("LOGSYRA database initialized successfully!")

    except sqlite3.Error:
        connection.rollback()
        raise

    finally:
        connection.close()


if __name__ == "__main__":
    init_db()
