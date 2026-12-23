"""SoldComps (https://sold-comps.com/docs): SOLD eBay listings. Server-side only.

GET {base}/v1/scrape?keyword=...&sold=true&count=60 with `Authorization: Bearer sc_...`.
The free plan allows only 100 requests/month, so results are cached for 24 hours and we always
request the smallest page (count=60).
"""
import logging
import requests
from django.conf import settings
from . import mock
from .cache import cached, TTL_SOLD
from .errors import MarketError
from .urls import safe_web_url

logger = logging.getLogger(__name__)

SOLDCOMPS_PATH = '/v1/scrape'
PAGE_SIZE = 60  # smallest size the API accepts (60, 120 or 240)


def _normalize(item):
  # Prices are decimal strings; a null soldPrice means the sale price is not known
  return {
    'title': item.get('title') or '',
    'price': float(item['soldPrice']),
    'currency': item.get('soldCurrency') or 'USD',
    'condition': item.get('condition'),
    'url': safe_web_url(item.get('url')),
    'image': safe_web_url(item.get('thumbnailUrl')),
    'sold_date': item.get('endedAt'),
  }


def _fetch(query, limit):
  if not settings.SOLDCOMPS_API_KEY:
    raise MarketError('SoldComps is not configured', status_code=503)
  try:
    response = requests.get(
      f"{settings.SOLDCOMPS_API_BASE}{SOLDCOMPS_PATH}",
      headers={'Authorization': f"Bearer {settings.SOLDCOMPS_API_KEY}"},
      params={'keyword': query, 'sold': 'true', 'count': PAGE_SIZE},
      timeout=15,
    )
    if response.status_code == 429:
      raise MarketError('SoldComps rate limit or monthly quota reached, try again later', status_code=503)
    if response.status_code == 401:
      raise MarketError('SoldComps rejected the API key', status_code=503)
    response.raise_for_status()
    items = response.json().get('items') or []
    return [_normalize(item) for item in items if item.get('soldPrice')][:limit]
  except (requests.RequestException, ValueError, TypeError, AttributeError, KeyError) as error:
    logger.warning('SoldComps request failed: %s', type(error).__name__)
    raise MarketError('SoldComps unavailable') from None


def search_sold(query, limit=20):
  if settings.MARKET_USE_MOCKS:
    return mock.sold_listings(query)
  params = {'q': query.lower(), 'limit': limit, 'base': settings.SOLDCOMPS_API_BASE}
  return cached('soldcomps_sold', params, TTL_SOLD, lambda: _fetch(query, limit))
