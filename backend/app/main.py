from contextlib import asynccontextmanager

from app.database import init_db
from app.routes import upload, events, stats, integrity, history
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize SQLite tables whenever the backend starts
    init_db()
    print("LOGSYRA database initialization completed!")

    yield


app = FastAPI(
    title="LOGSYRA API",
    description="Universal Log Pre-processing Framework",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://logsyra.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload.router, prefix="/api", tags=["Upload"])
app.include_router(events.router, prefix="/api", tags=["Events"])
app.include_router(stats.router, prefix="/api", tags=["Statistics"])
app.include_router(integrity.router, prefix="/api", tags=["Integrity"])
app.include_router(history.router, prefix="/api", tags=["Upload History"])


@app.get("/")
def home():
    return {
        "project": "LOGSYRA",
        "message": "LOGSYRA Backend is running!",
        "status": "success"
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "LOGSYRA API"
    }
