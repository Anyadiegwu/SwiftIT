import asyncio
import logging

from app.core.config import InitialAdminSettings
from app.core.database import get_engine, get_session_factory
from app.services.initial_data import InitialAdminConflictError, ensure_initial_admin

logger = logging.getLogger(__name__)


async def initialize(settings: InitialAdminSettings | None = None) -> tuple[str, bool]:
    settings = settings or InitialAdminSettings()

    async with get_session_factory()() as session:
        try:
            admin, created = await ensure_initial_admin(
                session,
                str(settings.initial_admin_email),
                settings.initial_admin_password.get_secret_value(),
            )
        except InitialAdminConflictError as error:
            message = (
                "A non-admin user already exists with email "
                f"{settings.initial_admin_email}"
            )
            raise RuntimeError(message) from error

    return admin.email, created


async def main() -> None:
    try:
        email, created = await initialize()
        action = "Created" if created else "Found existing"
        logger.info("%s initial admin: %s", action, email)
    finally:
        await get_engine().dispose()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(main())
