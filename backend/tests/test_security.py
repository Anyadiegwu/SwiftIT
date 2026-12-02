from datetime import timedelta

import pytest
from app.core.config import Settings
from app.core.security import (
    InvalidTokenError,
    create_token,
    decode_token,
    hash_password,
    verify_password,
)


def test_password_hash_round_trip() -> None:
    hashed = hash_password("correct-password1")

    assert hashed != "correct-password1"
    assert verify_password("correct-password1", hashed)
    assert not verify_password("wrong-password1", hashed)


def test_token_round_trip(settings: Settings) -> None:
    token = create_token("user-1", "access", timedelta(minutes=5), settings)

    assert decode_token(token, "access", settings) == "user-1"


def test_token_rejects_wrong_type(settings: Settings) -> None:
    token = create_token("user-1", "access", timedelta(minutes=5), settings)

    with pytest.raises(InvalidTokenError):
        decode_token(token, "refresh", settings)


def test_token_rejects_expired(settings: Settings) -> None:
    token = create_token("user-1", "access", timedelta(minutes=-1), settings)

    with pytest.raises(InvalidTokenError):
        decode_token(token, "access", settings)


def test_token_rejects_garbage(settings: Settings) -> None:
    with pytest.raises(InvalidTokenError):
        decode_token("not-a-token", "access", settings)
