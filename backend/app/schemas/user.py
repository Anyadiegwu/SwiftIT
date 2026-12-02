from uuid import UUID

from app.schemas.base import CamelModel


class UserOut(CamelModel):
    id: UUID
    email: str
    onboarding_completed: bool
