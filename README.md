# LOGSYRA
### Universal Log Pre-processing Framework

[![Python](https://img.shields.io/badge/Python-3.15-blue?logo=python)](https://www.python.org/)
[![React](https://img.shields.io/badge/React-Vite-61DAFB?logo=react)](https://react.dev/)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![License](https://img.shields.io/badge/License-To%20Be%20Decided-lightgrey)]()

LOGSYRA is a vendor-independent log pre-processing framework designed to collect, identify, parse, normalize, and organize log records from different sources into a consistent universal structure.

It helps simplify log management by converting different log formats into structured, standardized records while preserving original data and supporting integrity verification through SHA-256 hashing.

---

## Project Information

| Field | Details |
|---|---|
| Project Name | LOGSYRA |
| Problem Statement | Universal Log Pre-processing Framework |
| Category | Cybersecurity |
| Project Type | Web-based Log Pre-processing Framework |

## Key Features

- **Multi-format Log Upload:** Upload supported JSON, CSV, LOG, and TXT files.
- **Automatic Format Detection:** Identify file formats using file content.
- **Log Parsing:** Extract useful information from different log structures.
- **Universal Normalization:** Convert supported log records into a consistent structure.
- **Original Data Preservation:** Retain original log records for traceability.
- **SHA-256 Integrity Verification:** Generate hashes to help verify data integrity.
- **Processing Status Tracking:** Categorize records as successful, partial, or failed.
- **Processed Events Dashboard:** View, search, and inspect normalized events.
- **Export Functionality:** Export normalized events in JSON format.
- **Upload History:** Review previous uploads and reprocess or delete uploaded records.

## Technology Stack

### Frontend
- React.js
- Vite
- Tailwind CSS
- Lucide React

### Backend
- Python
- FastAPI
- SQLite
- Uvicorn

### Development Tools
- Visual Studio Code
- Git
- GitHub
- PowerShell

## System Architecture

```text
              LOG FILE SOURCES
                     |
                     v
              FILE UPLOAD
                     |
                     v
            FORMAT IDENTIFICATION
                     |
                     v
                LOG PARSER
                     |
                     v
           UNIVERSAL NORMALIZATION
                     |
             +-------+-------+
             |               |
             v               v
       ORIGINAL LOGS     NORMALIZED EVENTS
             |               |
             v               v
        SHA-256 HASH     SQLITE DATABASE
             |               |
             +-------+-------+
                     |
                     v
              WEB DASHBOARD
                     |
          +----------+----------+
          |          |          |
          v          v          v
       EVENTS     HISTORY    INTEGRITY
```

## Project Structure

```text
LOGSYRA/
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── database.py
│   │   ├── routes/
│   │   │   ├── events.py
│   │   │   ├── history.py
│   │   │   ├── integrity.py
│   │   │   ├── stats.py
│   │   │   └── upload.py
│   │   │
│   │   └── services/
│   │       ├── normalizer.py
│   │       └── processor.py
│   │
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── api.js
│   │   ├── index.css
│   │   └── main.jsx
│   │
│   ├── package.json
│   └── vite.config.js
│
└── .gitignore
```

## Installation and Setup

### Prerequisites

Install the following:

- Python
- Node.js and npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Rudra24341/LOGSYRA.git
cd LOGSYRA
```

### 2. Backend Setup

Open a terminal:

```powershell
cd backend

python -m venv .venv

.\.venv\Scripts\Activate.ps1

pip install -r requirements.txt
```

Start the backend:

```powershell
uvicorn app.main:app --reload
```

Backend URL:

```text
http://127.0.0.1:8000
```

Interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

### 3. Frontend Setup

Open another terminal:

```powershell
cd frontend

npm install

npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

## Processing Workflow

1. Upload a supported log file.
2. LOGSYRA identifies its format.
3. The processing engine reads and parses the records.
4. Original records are preserved.
5. SHA-256 hashes are generated for integrity verification.
6. Records are normalized into a universal structure.
7. Processing results are stored in SQLite.
8. Users can inspect events, upload history, and integrity information through the dashboard.

## Normalized Log Structure

LOGSYRA organizes supported log records into a common structure containing fields such as:

| Field | Description |
|---|---|
| Timestamp | Date and time associated with the event |
| Severity | Log severity level |
| Message | Original event message |
| Processing Status | Success, partial, or failed |
| Original Record Reference | Link to the corresponding original record |

The exact available fields depend on the input format and the information present in each log record.

## Project Objectives

- Reduce inconsistencies between different log formats.
- Simplify the preprocessing of logs from multiple sources.
- Provide a standardized structure for downstream analysis.
- Preserve original records for traceability.
- Support data integrity verification.
- Provide a simple and accessible interface for log processing.

## Future Scope

Potential improvements include:

- Support for additional vendor-specific log formats.
- More advanced parsing rules.
- Additional normalization schemas.
- Batch processing improvements.
- Enhanced integrity reports.
- Deployment for remote access.
- Integration with external monitoring and security platforms.

## Current Development Status

LOGSYRA is under active development as a hackathon prototype. The core upload, parsing, normalization, storage, dashboard, history, and integrity workflows are being developed and tested.

Some features and deployment configurations may evolve as development progresses.

## Repository

GitHub: https://github.com/Rudra24341/LOGSYRA

---

**LOGSYRA — Bringing diverse logs into one universal structure.**
