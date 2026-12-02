from pydantic import EmailStr, Field

from app.schemas.base import CamelModel


class SignUpRequest(CamelModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class SignInRequest(CamelModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)
