# Reselly

Resale research and inventory management. Reselly answers one question: **is this item worth buying to resell?** Search products, compare sold vs active listings, estimate profit after purchase cost, shipping and marketplace fees, save your research, and track inventory and completed sales.

- **Live site:** https://reselly.duckdns.org (AWS EC2, HTTPS via Let's Encrypt)
- **Video walkthrough:** _add link here_

## Features
- Register, log in, log out, and update your account email (token auth).
- **Saved Research** (CRUD): product name, category, condition, target purchase price, expected resale price, estimated profit, date researched.
- **Inventory** (CRUD): product name, category, purchase price, date purchased, status (Available/Sold), sale price and actual profit.
- **Market research:** search a product for sold and active listings with price stats, look up a barcode, estimate profit, and save a result to Research.

## Stack
Django 6, DRF, Gunicorn, psycopg3 | React 19, Vite, Tailwind, axios | PostgreSQL 17 | Redis (cache) | Nginx (static files, proxy, HTTPS) | Docker Compose | AWS EC2 + Certbot

## External APIs
All three are called **server-side** with `requests`, with timeouts, and cached in Redis. Keys never reach the browser.

| API | Used for | Cache TTL |
|---|---|---|
| [SoldComps](https://sold-comps.com/docs) | Completed/sold listing prices | 24 h (free plan: 100 requests/month) |
| eBay Browse API | Active listings (OAuth client credentials) | 10 min |
| UPCitemdb | Barcode/UPC product lookup | 24 h |

Set `MARKET_USE_MOCKS=True` to run the whole app with deterministic fake market data and no API keys.

## REST API (all under `/api/v1/`, token auth: `Authorization: Token <key>`)
| Method | Endpoint | Purpose |
|---|---|---|
| POST | `auth/register/` | Create account, returns token |
| POST | `auth/login/` | Log in, returns token |
| POST | `auth/logout/` | Delete token |
| GET, PATCH | `auth/me/` | View / update account |
| GET, POST | `research/` | List (`?category=`, `?search=`, `?ordering=`) / create. Fields include `quantity` and `source`, `source_url`, `source_address` |
| GET, PUT, PATCH, DELETE | `research/<id>/` | One saved research |
| POST | `research/<id>/buy/` | "I bought this": moves the entry into inventory (optional `quantity`, `purchase_price`, `date_purchased`, source fields) |
| GET, POST | `inventory/` | List (`?status=`, `?category=`) / create |
| GET, PUT, PATCH, DELETE | `inventory/<id>/` | One inventory item |
| GET | `market/search/?q=` | Sold + active listings with stats |
| GET | `market/listings/active/?q=` | Active listings (eBay) |
| GET | `market/listings/sold/?q=` | Sold listings (SoldComps) |
| GET | `market/upc/<barcode>/` | UPC lookup (UPCitemdb) |
| GET | `market/profit/` | Profit breakdown (`purchase_price`, `expected_resale_price`, optional `shipping`, `fee_rate`) |

Users only ever see their own research and inventory (other users' items return 404).

## Run locally
Requires Docker Desktop.
```bash
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
# edit .env: set SECRET_KEY and POSTGRES_PASSWORD (keep MARKET_USE_MOCKS=True without API keys)
docker compose up --build
```
App: http://localhost · API: http://localhost/api/v1/ (Postgres and Redis are not published to the host).

Frontend hot reload (optional): `cd frontend && npm install && npm run dev`, then open http://localhost:5173 (proxies `/api` to http://localhost).

### Environment variables
Every variable is listed in [`.env.example`](.env.example). Real keys are needed only with `MARKET_USE_MOCKS=False`: `SOLDCOMPS_API_KEY`, `EBAY_CLIENT_ID`, `EBAY_CLIENT_SECRET`, and optionally `UPCITEMDB_API_KEY`.

## Testing and CI
| What | Command |
|---|---|
| Backend tests + coverage gate | `docker compose exec backend pytest -q` |
| Backend lint | `ruff check backend` (dev tools: `pip install -r backend/requirements-dev.txt`) |
| Frontend lint / unit tests / build | `cd frontend && npm run lint && npm run test && npm run build` |
| End-to-end (Playwright, stack must be running) | `cd frontend && npx playwright install chromium && npm run test:e2e` |
| Read-only smoke test of the live site | `cd frontend && npm run test:e2e:prod` |

GitHub Actions (`.github/workflows/ci.yml`) runs lint, tests, coverage, `pip-audit`, `npm audit`, the production build and the Playwright suite on every push and pull request to `main`.

## Deploy to AWS EC2 (HTTPS)
1. Launch an Ubuntu EC2 instance (t3.micro works with 2 GB swap and a 20 GB disk; the default 8 GB fills up from Docker image builds), attach an Elastic IP, and open inbound ports 22 (your IP), 80 and 443.
2. Point a domain (for example a DuckDNS subdomain) at the Elastic IP.
3. Install Docker and git, clone this repo, and create `.env` on the server with `DEBUG=False`, a strong `SECRET_KEY` and `POSTGRES_PASSWORD`, `ALLOWED_HOSTS=<domain>`, `CSRF_TRUSTED_ORIGINS=https://<domain>`, `CORS_ALLOWED_ORIGINS=https://<domain>`.
4. `docker compose up -d --build`, then issue the certificate (webroot challenge on port 80):
   ```bash
   docker run --rm -v "$PWD/certbot/conf:/etc/letsencrypt" -v "$PWD/certbot/www:/var/www/certbot" certbot/certbot certonly --webroot -w /var/www/certbot --cert-name reselly -d <domain> --email <you> --agree-tos --no-eff-email
   ```
5. Switch Nginx to HTTPS: `docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build`.
6. Renewal: cron runs `scripts/renew-cert.sh` twice a day.

More detail: `.claude/skills/deploy-ec2/SKILL.md`.

## Claude Code configuration
`CLAUDE.md`, `.claude/settings.json` (permissions), `.claude/agents/` (api-reviewer, test-runner, docker-debugger), `.claude/skills/` (drf-resource, market-api-cache, deploy-ec2), `.mcp.json` (Postgres MCP via `DATABASE_URL`; Postgres needs a published port to use it locally).
