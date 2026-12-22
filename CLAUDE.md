# Reselly

Resale research + inventory app: "Is this item worth buying to resell?" Research sold vs active listings, estimate profit, save research, track inventory/sales.

## Stack
Django 6 + DRF + Gunicorn + psycopg3 | React + Vite + Tailwind + axios | PostgreSQL | Redis (cache) | Nginx (static + proxy + HTTPS) | Docker Compose | Deploy: AWS EC2 + Certbot (NOT Render/Vercel).

## Layout
`backend/` (reselly_proj, user_app, research_app, inventory_app, market_app, tests/) · `frontend/` · `nginx/` · `.claude/`

## Commands
- Up: `docker compose up --build` · Logs: `docker compose logs --tail=50 <svc>`
- Tests: `docker compose exec backend pytest -q`
- Migrate: `docker compose exec backend python manage.py makemigrations && ... migrate`
- Frontend: `cd frontend && npm run dev | build`

## Backend style (copied from ecom_proj; reference app: `C:\Users\foste\codeplatoon\django-assessment-1796246786690636-eagle-foster-miller\ecom_proj`)
- `APIView` classes, `TokenAuthentication` + `IsAuthenticated`, `from rest_framework import status as s`.
- 2-space indent. Per-app `models.py/serializers.py/views.py/urls.py`.
- Custom email user `user_app.Client`. Auth: `api/v1/auth/{register,login,logout,me}/`.
- Resources: `AllX` (list/create) + `AnX` (get/put|patch/delete) views, plural URLs under `api/v1/`.
- Ownership: always `get_object_or_404(Model, id=..., owner=request.user)`; never trust client user ids.
- Tests: numbered `backend/tests/test_NN_<what>.py` (success, fail-no-token, fail-other-users-item, not-found).
- No `print`, no `CORS_ALLOW_ALL_ORIGINS`, no hardcoded secrets.

## Domain
SavedResearch(product_name, category, condition, quantity, target_purchase_price, expected_resale_price, estimated_profit, source, source_url, source_address, date_researched) · InventoryItem(product_name, category, quantity, purchase_price, date_purchased, source, source_url, source_address, status Available|Sold, sale_price). Both owned by a user. Prices are per unit; profit and dashboard money totals multiply by quantity. `POST research/<id>/buy/` MOVES a research entry into inventory (the research row is deleted). `source` = marketplace/store name; link must be http(s).
External APIs (server-side `requests`, cached in Redis, keys from env): SoldComps (sold), eBay Browse (active), UPCitemdb (UPC lookup).

## Hard rules
- Secrets only via env/.env (gitignored). `.env.example` lists every variable. `DEBUG=False` in prod.
- Never read or print `.env`.
- Every CRUD op must be usable from the React UI.

## QA (run before every commit; CI in `.github/workflows/ci.yml` repeats it)
- Backend: `docker compose exec backend pytest -q` (coverage gate in `pytest.ini`); lint = `ruff check` (never `ruff format`, repo is 2-space). Dev tools in `backend/requirements-dev.txt`.
- Frontend (in `frontend/`): `npm run lint`, `npm run test` (Vitest), `npm run build`, `npm run test:e2e` (Playwright, needs the stack up), `npm run test:e2e:prod` (read-only, live site).
- Agents: `test-runner` (run suites), `test-writer` (new tests), `api-reviewer` (REST/ownership), `security-reviewer` (OWASP, run on auth/Nginx/Docker changes), `qa-e2e` (Playwright), `ui-reviewer` (a11y/mobile, `A11Y_ENFORCE=1`).
- E2E specs use `getByRole`/`getByLabel`/placeholder locators; update them whenever UI labels change.

## Frontend UI conventions
- Tokens in `frontend/src/index.css` (`bg-surface`, `text-ink`, `text-muted`, `border-line`, `bg-primary`, `text-profit`/`text-loss`); light/dark via a `.dark` class on `<html>`. Never hardcode slate/emerald/white colors or use `dark:` variants.
- Shared components: `components/ui.jsx` (Button, Card, StatTile, Badge, EmptyState, Skeleton, PageHeader, ErrorNotice, Logo), `Field.jsx` (Input, MoneyInput, Select, always labeled), `Modal.jsx` (Modal, ConfirmDialog), `Toast.jsx` (`useToast`). Layout: `AppShell.jsx` (sidebar on md+, bottom tab bar on phones).
- Mobile first: 44px tap targets (`min-h-11`), 16px inputs, `inputMode="decimal"` on money fields, no horizontal scroll at 360px. Axe checks run on every page in light and dark (`e2e/a11y-mobile.spec.js`) and fail CI.

## Token habits
- One feature per session; `/clear` between tasks; `/compact` at ~50% context.
- Use plan mode for new features. Delegate tests/log reading/review to subagents (`test-runner`, `docker-debugger`, `api-reviewer`); they return summaries only.
- Use skills `drf-resource`, `market-api-cache`, `deploy-ec2` instead of re-explaining conventions.
- Read files by line range; don't re-read after editing; don't dump logs or lockfiles.
