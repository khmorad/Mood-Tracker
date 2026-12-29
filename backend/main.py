import logging
import asyncio
import hmac
import os
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware

# ---------------------------------------------------------------------------
# Load environment variables before anything else so that services which read
# env vars at import time (e.g. Supabase client) pick up the correct values.
# ---------------------------------------------------------------------------
load_dotenv(Path(__file__).resolve().parent / ".env")

# ---------------------------------------------------------------------------
# Configure structured JSON logging as early as possible.
# This must happen before any module that calls logging.basicConfig() is
# imported so that setup_logging() can clear those handlers and replace them
# with the JSON handler.
# ---------------------------------------------------------------------------
from backend.utils.logging_config import setup_logging  # noqa: E402

setup_logging(level=logging.INFO)

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Application imports (after logging is configured)
# ---------------------------------------------------------------------------
from backend.routers import auth, emotions, journal_entries, plans, users  # noqa: E402
from backend.routers.account import router as account_router  # noqa: E402
from backend.services.supabase_client import supabase  # noqa: E402
from backend.tasks.emotion_scheduler import emotion_scheduler  # noqa: E402
from backend.tasks.plan_scheduler import plan_scheduler  # noqa: E402
from backend.middleware.logging_middleware import RequestLoggingMiddleware  # noqa: E402


# ---------------------------------------------------------------------------
# Lifespan: start / stop background schedulers
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    if os.getenv("VERCEL"):
        # Vercel only runs code while it answers a request, so the background
        # work happens in /tasks/daily there (see vercel.json)
        yield
        return

    # Startup
    logger.info("Starting background schedulers")

    emotion_task = asyncio.create_task(emotion_scheduler.start_scheduler())
    plan_task = asyncio.create_task(plan_scheduler.start_scheduler())

    logger.info("Emotion analysis scheduler started")
    logger.info("Plan management scheduler started")

    yield

    # Shutdown
    logger.info("Stopping background schedulers")

    emotion_scheduler.stop_scheduler()
    plan_scheduler.stop_scheduler()

    try:
        emotion_task.cancel()
        plan_task.cancel()
        await emotion_task
        await plan_task
    except asyncio.CancelledError:
        pass

    logger.info("All schedulers stopped successfully")


# ---------------------------------------------------------------------------
# FastAPI application
# ---------------------------------------------------------------------------
app = FastAPI(
    title="Mood Tracker API",
    version="1.0.0",
    lifespan=lifespan,
)

# RequestLoggingMiddleware must be added BEFORE CORSMiddleware so that the
# request ID and latency headers are present on every response (including
# pre-flight OPTIONS responses handled by CORS).
app.add_middleware(RequestLoggingMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
app.include_router(users.router)
app.include_router(journal_entries.router)
app.include_router(auth.router)
app.include_router(emotions.router)
app.include_router(plans.router)
app.include_router(account_router)


# ---------------------------------------------------------------------------
# Health-check endpoints
# ---------------------------------------------------------------------------
@app.get("/")
async def root():
    return {"message": "Mood Tracker API is running!"}


@app.get("/health")
async def health_check():
    try:
        supabase.table("user").select("user_id").limit(1).execute()
        return {"status": "healthy", "database": "connected"}
    except Exception:
        logger.exception({"event": "health_check_failed"})
        raise HTTPException(status_code=500, detail="Database connection failed")


@app.get("/tasks/daily")
async def run_daily_tasks(authorization: str = Header("")):
    """Work out the moods of the past days and end expired trials.

    Vercel calls this once a day and sends CRON_SECRET along.
    """
    secret = os.getenv("CRON_SECRET", "")
    if not secret or not hmac.compare_digest(
        authorization.encode(), f"Bearer {secret}".encode()
    ):
        raise HTTPException(status_code=401, detail="Not allowed")

    analyzed = await emotion_scheduler.analyze_missing_days(7)
    await plan_scheduler.check_expired_subscriptions()
    return {"analyzed": analyzed}


@app.get("/scheduler-status")
async def scheduler_status():
    return {
        "emotion_scheduler": {
            "running": emotion_scheduler.is_running
            if hasattr(emotion_scheduler, "is_running")
            else "unknown"
        },
        "plan_scheduler": {
            "running": plan_scheduler.is_running
            if hasattr(plan_scheduler, "is_running")
            else "unknown"
        },
        "status": "healthy",
    }

