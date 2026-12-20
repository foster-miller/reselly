# Reselly

Resale research and inventory management. Reselly answers one question: **is this item worth buying to resell?** Search products, compare sold vs active listings, estimate profit after purchase cost, shipping, and marketplace fees, save your research, track inventory and completed sales.

## External APIs
| API | Used for | Called from |
|---|---|---|
| SoldComps | Completed/sold listing prices | Django (`requests`), cached in Redis |
| eBay Browse API | Active listings | Django (`requests`), cached in Redis |
| UPCitemdb | Barcode/UPC product lookup | Django (`requests`), cached in Redis |

API keys live only in the server `.env`.

## Stack
Django, DRF, Gunicorn, psycopg3 | React, Vite, Tailwind, axios | PostgreSQL | Redis | Nginx | Docker Compose | AWS EC2 + Certbot

## Run locally
```bash
cp .env.example .env        # fill in values
docker compose up --build
```
App: http://localhost · API: http://localhost/api/v1/

## Tests
```bash
docker compose exec backend pytest -q
```

## Deployment
AWS EC2 running Docker Compose, Nginx terminating HTTPS with a Let's Encrypt certificate. See `.claude/skills/deploy-ec2/SKILL.md`.

## Claude Code configuration
`CLAUDE.md`, `.claude/settings.json` (permissions), `.claude/agents/` (api-reviewer, test-runner, docker-debugger), `.claude/skills/` (drf-resource, market-api-cache, deploy-ec2), `.mcp.json` (Postgres MCP via `DATABASE_URL`).
