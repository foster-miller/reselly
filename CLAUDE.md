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
SavedResearch(product_name, category, condition, target_purchase_price, expected_resale_price, estimated_profit, date_researched) · InventoryItem(product_name, category, purchase_price, date_purchased, status Available|Sold, sale_price). Both owned by a user.
External APIs (server-side `requests`, cached in Redis, keys from env): SoldComps (sold), eBay Browse (active), UPCitemdb (UPC lookup).

## Hard rules
- Secrets only via env/.env (gitignored). `.env.example` lists every variable. `DEBUG=False` in prod.
- Never read or print `.env`.
- Every CRUD op must be usable from the React UI.

## Token habits
- One feature per session; `/clear` between tasks; `/compact` at ~50% context.
- Use plan mode for new features. Delegate tests/log reading/review to subagents (`test-runner`, `docker-debugger`, `api-reviewer`); they return summaries only.
- Use skills `drf-resource`, `market-api-cache`, `deploy-ec2` instead of re-explaining conventions.
- Read files by line range; don't re-read after editing; don't dump logs or lockfiles.
