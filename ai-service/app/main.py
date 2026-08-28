"""
Nexora AI Engine — FastAPI service.

Handles model routing, multi-provider LLM/image/audio/video generation,
the agent runtime, the AI Council, RAG over uploaded documents, and
conversation memory. Called internally by the Django backend
(see backend/apps/*/services.py) — never exposed directly to the frontend.
"""
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import agents, audio, chat, coding, documents, generate, image, research, video, workflows
from app.core.config import get_settings
from app.core.exceptions import AIServiceError, ai_service_exception_handler, unhandled_exception_handler
from app.core.logging import configure_logging
from app.memory.storage import close_client

settings = get_settings()
configure_logging(settings.DEBUG)
logger = logging.getLogger(__name__)

app = FastAPI(
    title=settings.APP_NAME,
    description="Multi-provider AI orchestration engine for Nexora AI.",
    version="1.0.0",
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_exception_handler(AIServiceError, ai_service_exception_handler)
app.add_exception_handler(Exception, unhandled_exception_handler)

API_PREFIX = settings.API_V1_PREFIX
app.include_router(chat.router, prefix=API_PREFIX)
app.include_router(generate.router, prefix=API_PREFIX)
app.include_router(image.router, prefix=API_PREFIX)
app.include_router(audio.router, prefix=API_PREFIX)
app.include_router(video.router, prefix=API_PREFIX)
app.include_router(research.router, prefix=API_PREFIX)
app.include_router(coding.router, prefix=API_PREFIX)
app.include_router(documents.router, prefix=API_PREFIX)
app.include_router(agents.router, prefix=API_PREFIX)
app.include_router(workflows.router, prefix=API_PREFIX)


@app.get("/health", tags=["meta"])
async def health_check():
    return {"status": "ok", "service": settings.APP_NAME}


@app.on_event("startup")
async def on_startup():
    logger.info("%s starting up (env=%s)", settings.APP_NAME, settings.ENV)


@app.on_event("shutdown")
async def on_shutdown():
    await close_client()
    logger.info("%s shutting down", settings.APP_NAME)
