# SwiftIT

A job-application assistant. People sign up, complete a short onboarding wizard
with the details used for applications, then chat with an assistant that knows
their background.

```
SwiftIT/
  frontend/   Next.js 16, Tailwind CSS 4, Biome, Playwright
  backend/    FastAPI, SQLAlchemy 2 (async), Alembic, uv, Ruff, flake8, pytest
  docker-compose.yml   PostgreSQL for local development
```

## Run it locally

1. Start PostgreSQL: `docker compose up -d`
2. Backend: follow `backend/README.md`, then run it on port 8000
3. Frontend: follow `frontend/README.md`, then open http://localhost:3000

The frontend proxies `/api/*` to the backend, so the httpOnly auth cookies are
first-party and no CORS setup is needed.

## Conventions

- No comments or docstrings in any file
- Frontend styling uses inline Tailwind classes only
- Frontend: `pnpm lint`, `pnpm typecheck`, `pnpm test:e2e`
- Backend: `uv run ruff check .`, `uv run flake8 .`, `uv run mypy`, `uv run pytest`
