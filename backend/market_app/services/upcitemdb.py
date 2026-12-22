"""UPCitemdb: barcode (UPC/EAN) product lookup. Server-side only.

Without a key it uses the free trial endpoint (rate limited); with a key it uses the paid v1 endpoint.
"""
import logging
import requests
from django.conf import settings
from . import mock
from .cache import cached, TTL_UPC
from .errors import MarketError

logger = logging.getLogger(__name__)


V1_URL = 'https://api.upcitemdb.com/prod/v1/lookup'
TRIAL_URL = 'https://api.upcitemdb.com/prod/trial/lookup'


def _get(url, upc, headers=None):
  return requests.get(url, headers=headers or {}, params={'upc': upc}, timeout=10)


def _fetch(upc):
  try:
    response = None
    if settings.UPCITEMDB_API_KEY:
      response = _get(V1_URL, upc, {'user_key': settings.UPCITEMDB_API_KEY, 'key_type': '3scale'})
      if response.status_code in (401, 403):
        # A rejected key must not break lookups: fall back to the free trial endpoint
        logger.warning('UPCitemdb rejected the API key; using the trial endpoint')
        response = None
    if response is None:
      response = _get(TRIAL_URL, upc)
    if response.status_code == 429:
      raise MarketError('UPCitemdb is rate limiting requests (free tier), wait a minute and try again', status_code=503)
    if response.status_code == 400:
      raise MarketError('UPCitemdb did not accept that barcode, check the digits', status_code=400)
    if response.status_code == 404:
      raise MarketError('No product found for that barcode', status_code=404)
    if response.status_code >= 400:
      logger.warning('UPCitemdb returned HTTP %s', response.status_code)
    response.raise_for_status()
    items = response.json().get('items', [])
  except (requests.RequestException, ValueError, AttributeError) as error:
    logger.warning('UPCitemdb request failed: %s', type(error).__name__)
    raise MarketError('UPCitemdb unavailable') from None
  if not items:
    raise MarketError('No product found for that barcode', status_code=404)
  item = items[0]
  images = item.get('images') or []
  return {
    'upc': upc,
    'title': item.get('title', ''),
    'brand': item.get('brand'),
    'category': item.get('category'),
    'image': images[0] if images else None,
  }


def lookup_upc(upc):
  if settings.MARKET_USE_MOCKS:
    return mock.upc_product(upc)
  return cached('upcitemdb', {'upc': upc}, TTL_UPC, lambda: _fetch(upc))
