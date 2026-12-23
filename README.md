# Reselly

- **Live site:** https://reselly.duckdns.org (AWS EC2, HTTPS via Let's Encrypt)
- **Video walkthrough:** _add link here_

## Project description and purpose
Reselly is a resale research and inventory app for people who flip items on marketplaces such as eBay, Facebook Marketplace or OfferUp. It answers one question: **is this item worth buying to resell?**

Before buying, you search a product (or scan its barcode) and see what it recently **sold** for next to what is **listed now**. Reselly suggests a listing range, lets you throw out listings that are not true comparables, and estimates profit after your purchase price, shipping and marketplace fees. You save the research, mark "I bought this" to move it into your inventory, and later mark it sold. A dashboard totals what you spent, earned and still have in stock.

## Features
- **Accounts:** register, log in, log out, change email or password, delete the account (token authentication). Everyone only ever sees their own data.
- **Saved Research (CRUD):** product name, optional details (edition, model, color, size), category, condition, quantity, buy and resale price per unit, estimated profit, and where it was found (store or marketplace name, optional link and address). Search and sort.
- **I bought this:** moves a research entry into inventory (the research entry is removed) with the price you actually paid.
- **Inventory (CRUD):** the same fields plus purchase date, status (Available or Sold), sale price and actual profit. Prices are per unit; profit and totals multiply by quantity.
- **Listings per inventory item:** list one item on several sites (for example Facebook Marketplace and eBay). Each listing has its own price, marketplace fee percent (typical fees fill in from the site name, and you can edit them; local-pickup sites are 0%) and optional shipping, and shows the potential profit after that site's fee. The card highlights the best listing, and "Mark sold" can pre-fill the sale price and site from a listing.
- **Market page:** search by name plus details, or look up a barcode by typing it or scanning it with the phone camera (decoded in the browser). Sold and active listings with price stats, a suggested listing range (the middle half of recent sold prices), a Live or Sample data badge, recent searches you can tap to run again, a profit estimate, and "Save to research".
- **Comp filtering:** untick listings that are not real comparables, or add "must include" and "exclude" words. Counts and prices update instantly.
- **Price Check** on any research or inventory item: what it sold for lately and a suggested range, with the same filters.
- **Dashboard:** realized profit, revenue, spending, stock, best and worst flip, recent research, what is in stock, and quick actions.
- **Design:** mobile first (bottom tab bar on phones), light and dark mode, accessibility checks (axe) in the test suite.

## External APIs
All three are called **server-side** from Django with `requests` (with timeouts) and cached in Redis. API keys stay on the server and never reach the browser or git.

| API | What it does in Reselly | Cache |
|---|---|---|
| [SoldComps](https://sold-comps.com/docs) | **Sold listings**: what an item actually sold for (free plan: 100 requests per month) | 24 h |
| [eBay Browse API](https://developer.ebay.com/api-docs/buy/browse/overview.html) | **Active listings**: what similar items are listed for right now (OAuth client credentials) | 10 min |
| [UPCitemdb](https://www.upcitemdb.com/api/explorer) | **Barcode lookup**: turns a UPC into a product name, which is then searched | 24 h |

Set `MARKET_USE_MOCKS=True` to run the whole app with deterministic sample market data and no API keys. The Market page shows a "Sample data" badge in that mode.

## Run locally with Docker Compose
Requires Docker Desktop.

```bash
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
# edit .env: set SECRET_KEY and POSTGRES_PASSWORD (leave MARKET_USE_MOCKS=True if you have no API keys)
docker compose up --build
```

Open http://localhost for the app, or http://localhost/api/v1/ for the API. Nginx serves the React build and proxies `/api` to Django (Gunicorn). Postgres and Redis are not published to the host. Migrations run automatically when the backend starts.

Frontend hot reload (optional): `cd frontend && npm install && npm run dev`, then open http://localhost:5173 (it proxies `/api` to http://localhost).

### Environment variables
[`.env.example`](.env.example) lists every environment variable the project needs, with placeholder values only. Copy it to `.env` (which is git-ignored) and fill it in. Real API keys are only needed with `MARKET_USE_MOCKS=False`: `SOLDCOMPS_API_KEY`, `EBAY_CLIENT_ID`, `EBAY_CLIENT_SECRET`, and optionally `UPCITEMDB_API_KEY`. In production set `DEBUG=False`, a strong `SECRET_KEY` and `POSTGRES_PASSWORD`, and `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS` and `CORS_ALLOWED_ORIGINS` for your domain.

## Stack
Django 6, Django REST Framework, Gunicorn, psycopg3 | React 19, Vite, Tailwind CSS, axios | PostgreSQL 17 | Redis (cache) | Nginx (static files, reverse proxy, HTTPS) | Docker Compose | AWS EC2 + Certbot

## REST API
Everything is under `/api/v1/` and uses token auth (`Authorization: Token <key>`) except register and login. Lists accept `?search=` and `?ordering=` (a leading `-` reverses). Other users' items return 404.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `auth/register/` | Create an account, returns a token |
| POST | `auth/login/` | Log in, returns a token |
| POST | `auth/logout/` | Delete the token |
| GET, PATCH, DELETE | `auth/me/` | View, update or delete the account |
| POST | `auth/password/` | Change the password |
| GET, POST | `research/` | List (`?category=`) or create saved research |
| GET, PUT, PATCH, DELETE | `research/<id>/` | One saved research |
| POST | `research/<id>/buy/` | "I bought this": moves the entry into inventory |
| GET, POST | `inventory/` | List (`?status=`, `?category=`) or create |
| GET, PUT, PATCH, DELETE | `inventory/<id>/` | One inventory item (includes its `listings`) |
| GET, POST | `inventory/<id>/listings/` | Where an item is listed: site, price, `fee_percent`, shipping, link; the response adds `fee_amount`, `profit_each` and `potential_profit` |
| GET, PUT, PATCH, DELETE | `inventory/<id>/listings/<listing_id>/` | One listing |
| GET | `dashboard/` | Totals, best and worst flip, recent research, in-stock items |
| GET | `market/search/?q=` | Sold and active listings with price stats |
| GET | `market/listings/active/?q=` | Active listings (eBay) |
| GET | `market/listings/sold/?q=` | Sold listings (SoldComps) |
| GET | `market/upc/<barcode>/` | Barcode lookup (UPCitemdb) |
| GET | `market/profit/` | Profit breakdown (`purchase_price`, `expected_resale_price`, optional `shipping`, `fee_rate`) |
| GET | `market/status/` | Whether market data is live or sample, and which providers are configured |
| GET, DELETE | `market/history/` | Recent searches and scans; clear them all |
| DELETE | `market/history/<id>/` | Remove one recent search |

## Testing and CI
| What | Command |
|---|---|
| Backend tests + coverage gate (135 tests) | `docker compose exec backend pytest -q` |
| Backend lint | `ruff check backend` (dev tools: `pip install -r backend/requirements-dev.txt`) |
| Frontend lint, unit tests (Vitest), build | `cd frontend && npm run lint && npm run test && npm run build` |
| End-to-end (Playwright, including axe accessibility checks on every page in light and dark mode; stack must be running) | `cd frontend && npx playwright install chromium && npm run test:e2e` |
| Read-only smoke test of the live site | `cd frontend && npm run test:e2e:prod` |

GitHub Actions (`.github/workflows/ci.yml`) runs lint, tests, coverage, `pip-audit`, `npm audit`, the production build and the Playwright suite on every push and pull request to `main`.

## Deploy to AWS EC2 (HTTPS)
1. Launch an Ubuntu EC2 instance (t3.micro works with 2 GB swap and a 20 GB disk; the default 8 GB fills up from Docker image builds), attach an Elastic IP, and open inbound ports 22 (your IP only), 80 and 443.
2. Point a domain (for example a DuckDNS subdomain) at the Elastic IP.
3. Install Docker and git, clone this repo, and create `.env` on the server with `DEBUG=False`, a strong `SECRET_KEY` and `POSTGRES_PASSWORD`, `ALLOWED_HOSTS=<domain>`, `CSRF_TRUSTED_ORIGINS=https://<domain>`, `CORS_ALLOWED_ORIGINS=https://<domain>`, `MARKET_USE_MOCKS=False` and the API keys.
4. `docker compose up -d --build`, then issue the certificate (webroot challenge on port 80):
   ```bash
   docker run --rm -v "$PWD/certbot/conf:/etc/letsencrypt" -v "$PWD/certbot/www:/var/www/certbot" certbot/certbot certonly --webroot -w /var/www/certbot --cert-name reselly -d <domain> --email <you> --agree-tos --no-eff-email
   ```
5. Switch Nginx to HTTPS: `docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build`.
6. Renewal: cron runs `scripts/renew-cert.sh` twice a day. Test it with `certbot renew --dry-run`.

**Updating a running server:** `git pull`, then run the command in step 5 again (migrations apply on start), then check `docker compose logs --tail=50 backend`.

The barcode camera needs HTTPS (browsers only allow camera access on secure pages). Typing the digits works everywhere.

More detail: `.claude/skills/deploy-ec2/SKILL.md`.

## Claude Code configuration
Project-specific setup committed to the repo:
- `CLAUDE.md`: project conventions and commands.
- `.claude/settings.json`: permissions (safe commands allowed, `.env` and build folders denied).
- `.claude/skills/`: `drf-resource` (new owned CRUD resource), `market-api-cache` (external API client with Redis caching), `deploy-ec2` (EC2, Nginx and Certbot deploy).
- `.claude/agents/`: `api-reviewer`, `security-reviewer`, `test-runner`, `test-writer`, `qa-e2e`, `ui-reviewer`, `docker-debugger`.
- `.mcp.json`: Postgres MCP server (connection string from `DATABASE_URL`, no secrets in the file; Postgres needs a published port to use it locally) and a headless Playwright MCP server.
