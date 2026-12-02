from datetime import timedelta
from uuid import uuid4

from app.core.config import Settings
from app.core.security import create_token
from httpx import AsyncClient

from tests.conftest import TEST_PASSWORD, register


async def test_sign_up_creates_user_and_session(client: AsyncClient) -> None:
    body = await register(client)

    assert body["email"] == "ada@example.com"
    assert body["onboardingCompleted"] is False
    assert "access_token" in client.cookies
    assert "refresh_token" in client.cookies
    me = await client.get("/api/v1/users/me")
    assert me.status_code == 200
    assert me.json()["email"] == "ada@example.com"


async def test_sign_up_rejects_duplicate_email_ignoring_case(
    client: AsyncClient, second_client: AsyncClient
) -> None:
    await register(client, "Ada@Example.com")

    response = await second_client.post(
        "/api/v1/auth/sign-up",
        json={"email": "ada@example.com", "password": TEST_PASSWORD},
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "An account with this email already exists"


async def test_sign_up_rejects_short_password(client: AsyncClient) -> None:
    response = await client.post(
        "/api/v1/auth/sign-up",
        json={"email": "ada@example.com", "password": "short"},
    )

    assert response.status_code == 422


async def test_sign_in_with_valid_credentials(
    client: AsyncClient, second_client: AsyncClient
) -> None:
    await register(client)

    response = await second_client.post(
        "/api/v1/auth/sign-in",
        json={"email": "ADA@example.com", "password": TEST_PASSWORD},
    )

    assert response.status_code == 200
    assert response.json()["email"] == "ada@example.com"
    set_cookie = response.headers.get_list("set-cookie")
    assert any("HttpOnly" in header for header in set_cookie)


async def test_sign_in_rejects_wrong_password(client: AsyncClient) -> None:
    await register(client)

    response = await client.post(
        "/api/v1/auth/sign-in",
        json={"email": "ada@example.com", "password": "wrong-password1"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Email or password is incorrect"


async def test_sign_in_rejects_unknown_email(client: AsyncClient) -> None:
    response = await client.post(
        "/api/v1/auth/sign-in",
        json={"email": "nobody@example.com", "password": TEST_PASSWORD},
    )

    assert response.status_code == 401


async def test_current_user_requires_a_session(client: AsyncClient) -> None:
    response = await client.get("/api/v1/users/me")

    assert response.status_code == 401


async def test_current_user_rejects_tampered_cookie(client: AsyncClient) -> None:
    client.cookies.set("access_token", "tampered")

    response = await client.get("/api/v1/users/me")

    assert response.status_code == 401


async def test_current_user_rejects_token_for_missing_user(
    client: AsyncClient, settings: Settings
) -> None:
    token = create_token(str(uuid4()), "access", timedelta(minutes=5), settings)
    client.cookies.set("access_token", token)

    response = await client.get("/api/v1/users/me")

    assert response.status_code == 401


async def test_current_user_rejects_non_uuid_subject(
    client: AsyncClient, settings: Settings
) -> None:
    token = create_token("not-a-uuid", "access", timedelta(minutes=5), settings)
    client.cookies.set("access_token", token)

    response = await client.get("/api/v1/users/me")

    assert response.status_code == 401


async def test_refresh_issues_new_cookies(client: AsyncClient) -> None:
    await register(client)

    response = await client.post("/api/v1/auth/refresh")

    assert response.status_code == 204
    assert any(
        header.startswith("access_token=")
        for header in response.headers.get_list("set-cookie")
    )


async def test_refresh_requires_refresh_cookie(client: AsyncClient) -> None:
    response = await client.post("/api/v1/auth/refresh")

    assert response.status_code == 401


async def test_refresh_rejects_access_token(client: AsyncClient) -> None:
    await register(client)
    client.cookies.set("refresh_token", client.cookies["access_token"])

    response = await client.post("/api/v1/auth/refresh")

    assert response.status_code == 401


async def test_sign_out_clears_session(client: AsyncClient) -> None:
    await register(client)

    response = await client.post("/api/v1/auth/sign-out")

    assert response.status_code == 204
    me = await client.get("/api/v1/users/me")
    assert me.status_code == 401
