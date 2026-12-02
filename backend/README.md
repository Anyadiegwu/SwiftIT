# SwiftIT backend

FastAPI, SQLAlchemy 2 (async, asyncpg), Alembic, JWT auth in httpOnly cookies.
Chat replies come from Gemini with OpenRouter as the fallback.

## Setup

```
uv sync
cp .env.example .env
uv run alembic upgrade head
uv run python -m app.initial_data
uv run uvicorn app.main:app --reload
```

Fill every empty value in `.env`. The model names are required settings with no
defaults, so pick the Gemini and OpenRouter models you want to use.

`INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` are used only by the
initial-data command. The password must contain 12 to 128 characters. Running
the command again leaves an existing admin and its password unchanged. It fails
instead of elevating an ordinary account that already uses the configured email.

## Quality checks

```
uv run ruff format .
uv run ruff check .
uv run flake8 .
uv run mypy
uv run pytest
```

Tests run against in-memory SQLite and a fake LLM. Coverage must stay at or
above 90 percent.

## Migrations

```
uv run alembic revision --autogenerate -m "describe the change"
uv run alembic upgrade head
```

## Layout

```
app/
  api/            Routers, dependencies, error mapping
  core/           Settings, database, security
  models/         SQLAlchemy models
  schemas/        Pydantic schemas (camelCase over the wire)
  services/       Auth, profile, chat, prompts, resume storage, LLM providers
alembic/          Migrations
tests/            pytest suite
```
