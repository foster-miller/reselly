import hashlib
import json
from django.conf import settings
from django.core.cache import cache

# Time-to-live in seconds per kind of data
TTL_SOLD = 24 * 60 * 60  # SoldComps free plan is only 100 requests/month
TTL_ACTIVE = 10 * 60
TTL_UPC = 24 * 60 * 60


def cached(namespace, params, ttl, fetch):
  """Return the cached value for (namespace, params) or call fetch() and cache the result.

  Only successful results are cached: if fetch() raises, nothing is stored.
  """
  params = dict(params, mock=settings.MARKET_USE_MOCKS)
  digest = hashlib.sha1(json.dumps(params, sort_keys=True).encode()).hexdigest()
  key = f"market:{namespace}:{digest}"
  hit = cache.get(key)
  if hit is not None:
    return hit
  value = fetch()
  cache.set(key, value, ttl)
  return value
