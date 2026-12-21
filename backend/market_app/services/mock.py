"""Deterministic fake data so the app works before real API keys exist (MARKET_USE_MOCKS=True)."""
import hashlib


def _base_price(query):
  # Stable pseudo price between 20 and 220 derived from the query text
  return 20 + int(hashlib.sha1(query.lower().encode()).hexdigest(), 16) % 200


def _listing(query, i, price, sold):
  return {
    'title': f"{query.title()} - sample {'sold' if sold else 'listing'} #{i + 1}",
    'price': round(price, 2),
    'currency': 'USD',
    'condition': ['New', 'Used', 'Like New'][i % 3],
    'url': 'https://www.ebay.com/',
    'image': None,
    'sold_date': f"2026-12-{(i % 20) + 1:02d}" if sold else None,
  }


def active_listings(query):
  base = _base_price(query)
  return [_listing(query, i, base * (1.15 + 0.05 * i), False) for i in range(6)]


def sold_listings(query):
  base = _base_price(query)
  return [_listing(query, i, base * (0.85 + 0.04 * i), True) for i in range(6)]


def upc_product(upc):
  return {
    'upc': upc,
    'title': f"Sample product {upc}",
    'brand': 'SampleBrand',
    'category': 'Electronics',
    'image': None,
  }
