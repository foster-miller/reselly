"""eBay Browse API: ACTIVE listings. Server-side only; credentials come from settings/env."""
import base64
import logging
import requests
from django.conf import settings
from django.core.cache import cache
from . import mock
from .cache import cached, TTL_ACTIVE
from .errors import MarketError
from .urls import safe_web_url

logger = logging.getLogger(__name__)

TOKEN_CACHE_KEY = 'market:ebay:token'
SCOPE = 'https://api.ebay.com/oauth/api_scope'


def _get_token(force_refresh=False):
  if force_refresh:
    cache.delete(TOKEN_CACHE_KEY)
  token = cache.get(TOKEN_CACHE_KEY)
  if token:
    return token
  credentials = f"{settings.EBAY_CLIENT_ID}:{settings.EBAY_CLIENT_SECRET}".encode()
  try:
    response = requests.post(
      f"{settings.EBAY_API_BASE}/identity/v1/oauth2/token",
      headers={
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': 'Basic ' + base64.b64encode(credentials).decode(),
      },
      data={'grant_type': 'client_credentials', 'scope': SCOPE},
      timeout=10,
    )
    response.raise_for_status()
    body = response.json()
    token = body['access_token']
    expires_in = int(body.get('expires_in', 7200))
  except (requests.RequestException, ValueError, KeyError, TypeError) as error:
    logger.warning('eBay token request failed: %s', type(error).__name__)
    raise MarketError('eBay unavailable') from None
  cache.set(TOKEN_CACHE_KEY, token, max(expires_in - 60, 60))
  return token


def _normalize(item):
  price = item.get('price') or {}
  return {
    'title': item.get('title', ''),
    'price': float(price.get('value', 0)),
    'currency': price.get('currency', 'USD'),
    'condition': item.get('condition'),
    'url': safe_web_url(item.get('itemWebUrl')),
    'image': safe_web_url((item.get('image') or {}).get('imageUrl')),
    'sold_date': None,
  }


def _search(query, limit, token):
  return requests.get(
    f"{settings.EBAY_API_BASE}/buy/browse/v1/item_summary/search",
    headers={'Authorization': f"Bearer {token}", 'X-EBAY-C-MARKETPLACE-ID': 'EBAY_US'},
    params={'q': query, 'limit': limit},
    timeout=10,
  )


def _fetch(query, limit):
  if not (settings.EBAY_CLIENT_ID and settings.EBAY_CLIENT_SECRET):
    raise MarketError('eBay is not configured', status_code=503)
  try:
    response = _search(query, limit, _get_token())
    if response.status_code == 401:  # cached token was revoked or expired early: refresh once
      response = _search(query, limit, _get_token(force_refresh=True))
    response.raise_for_status()
    items = response.json().get('itemSummaries', [])
    return [_normalize(item) for item in items]
  except (requests.RequestException, ValueError, TypeError, AttributeError) as error:
    logger.warning('eBay search failed: %s', type(error).__name__)
    raise MarketError('eBay unavailable') from None


def search_active(query, limit=20):
  if settings.MARKET_USE_MOCKS:
    return mock.active_listings(query)
  params = {'q': query.lower(), 'limit': limit, 'base': settings.EBAY_API_BASE}
  return cached('ebay_active', params, TTL_ACTIVE, lambda: _fetch(query, limit))
