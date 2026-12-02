from __future__ import annotations

from typing import TYPE_CHECKING, Any
from uuid import UUID

from sqlalchemy import JSON, ForeignKey, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, IdMixin, TimestampMixin

if TYPE_CHECKING:
    from app.models.user import User


class Profile(IdMixin, TimestampMixin, Base):
    __tablename__ = "profiles"

    user_id: Mapped[UUID] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="CASCADE"), unique=True
    )
    full_name: Mapped[str] = mapped_column(String(120))
    phone: Mapped[str] = mapped_column(String(30))
    location: Mapped[str] = mapped_column(String(120))
    headline: Mapped[str] = mapped_column(String(160))
    linkedin_url: Mapped[str | None] = mapped_column(String(500), default=None)
    portfolio_url: Mapped[str | None] = mapped_column(String(500), default=None)
    experiences: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list)
    education: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list)
    skills: Mapped[list[str]] = mapped_column(JSON, default=list)
    desired_roles: Mapped[list[str]] = mapped_column(JSON, default=list)
    preferred_locations: Mapped[list[str]] = mapped_column(JSON, default=list)
    work_modes: Mapped[list[str]] = mapped_column(JSON, default=list)
    resume_file_name: Mapped[str | None] = mapped_column(String(255), default=None)
    resume_storage_key: Mapped[str | None] = mapped_column(String(500), default=None)

    user: Mapped[User] = relationship(back_populates="profile")
