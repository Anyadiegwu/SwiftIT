from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api.errors import register_exception_handlers
from app.api.router import api_router
from app.core.database import get_engine


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    yield
    await get_engine().dispose()


def create_app() -> FastAPI:
    application = FastAPI(title="SwiftIT API", version="0.1.0", lifespan=lifespan)
    register_exception_handlers(application)
    application.include_router(api_router)
    return application


app = create_app()
