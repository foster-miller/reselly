---
name: market-api-cache
description: Build or modify a server-side external API client (SoldComps, eBay Browse, UPCitemdb) in market_app using requests with Redis caching. Use when touching market_app/services or market endpoints.
---

# External API client + Redis cache

Layout: `backend/market_app/services/<provider>.py` (one module per API) + thin `APIView`s in `views.py` (authenticated, `GET` only).

Rules:
- Keys only from `django.conf.settings` (`SOLDCOMPS_API_KEY`, `EBAY_CLIENT_ID/SECRET`, `UPCITEMDB_API_KEY`). Never return or log them; never call these APIs from the browser.
- Always `requests.get(..., timeout=10)`, `raise_for_status()` inside try/except `requests.RequestException` -> return 502 `{"detail": "<provider> unavailable"}`. Missing/empty key -> 503 with a clear detail (so the app runs without keys during dev).
- Cache with `django.core.cache.cache` (Redis backend): key `f"{provider}:{endpoint}:{sha1(sorted params)}"`; TTLs: sold comps 6h, active listings 10m, UPC lookup 24h, eBay OAuth token until `expires_in - 60s`. Cache successes only.
- eBay Browse: client-credentials OAuth token (cached) -> `GET /buy/browse/v1/item_summary/search?q=`. SoldComps: `GET https://api.sold-comps.com/v1/scrape?keyword=&sold=true&count=60` with `Authorization: Bearer sc_...` (free plan = 100 requests/month, so cache 24h; items use `soldPrice` string, `endedAt`, `thumbnailUrl`). UPCitemdb: `/prod/trial/lookup?upc=` (free tier rate-limited; cache hard).
- Normalize each provider to one shape: `{title, price, currency, condition, url, image, sold_date|null}` so the frontend is provider-agnostic.
- Profit endpoint (pure function, unit-test it): `profit = expected_resale - purchase - shipping - (expected_resale * fee_rate)`; return the breakdown, default eBay fee rate from a constant.
- Tests: mock `requests.get` and the cache; assert 401 without token, cache hit skips the HTTP call, upstream failure -> 502.
