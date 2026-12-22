from decimal import Decimal, ROUND_HALF_UP

DEFAULT_FEE_RATE = Decimal('0.1325')  # approximate eBay final value fee
CENTS = Decimal('0.01')


def calculate_profit(purchase_price, expected_resale_price, shipping=Decimal('0'), fee_rate=DEFAULT_FEE_RATE):
  """profit = resale - purchase - shipping - (resale * fee_rate). Returns a breakdown of strings."""
  purchase_price = Decimal(purchase_price)
  resale = Decimal(expected_resale_price)
  shipping = Decimal(shipping)
  fee_rate = Decimal(fee_rate)
  fees = (resale * fee_rate).quantize(CENTS, rounding=ROUND_HALF_UP)
  profit = (resale - purchase_price - shipping - fees).quantize(CENTS, rounding=ROUND_HALF_UP)
  roi = (profit / purchase_price * 100).quantize(CENTS, rounding=ROUND_HALF_UP) if purchase_price else None
  return {
    'purchase_price': str(purchase_price.quantize(CENTS)),
    'expected_resale_price': str(resale.quantize(CENTS)),
    'shipping': str(shipping.quantize(CENTS)),
    'fee_rate': str(fee_rate),
    'fees': str(fees),
    'estimated_profit': str(profit),
    'roi_percent': str(roi) if roi is not None else None,
  }


def percentile(sorted_prices, fraction):
  """Linear-interpolated percentile of an already sorted, non-empty list (fraction 0..1)."""
  position = (len(sorted_prices) - 1) * fraction
  lower = int(position)
  upper = min(lower + 1, len(sorted_prices) - 1)
  return sorted_prices[lower] + (sorted_prices[upper] - sorted_prices[lower]) * (position - lower)


def price_stats(listings):
  """Count/min/max/average/median and the middle 50% (p25 to p75) of listing prices.
  The middle 50% ignores a few unusually cheap or pricey listings (e.g. special editions).
  Values are None when there are no listings."""
  prices = sorted(l['price'] for l in listings if l.get('price'))
  if not prices:
    return {'count': 0, 'min': None, 'max': None, 'average': None, 'median': None, 'p25': None, 'p75': None}
  mid = len(prices) // 2
  median = prices[mid] if len(prices) % 2 else (prices[mid - 1] + prices[mid]) / 2
  return {
    'count': len(prices),
    'min': round(prices[0], 2),
    'max': round(prices[-1], 2),
    'average': round(sum(prices) / len(prices), 2),
    'median': round(median, 2),
    'p25': round(percentile(prices, 0.25), 2),
    'p75': round(percentile(prices, 0.75), 2),
  }
