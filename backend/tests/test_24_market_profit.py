"""
User story: As a reseller, I want to know my profit after shipping and marketplace fees.

profit = resale - purchase - shipping - (resale * fee_rate), default fee rate 13.25%.
GET "market_profit" returns the breakdown; missing or invalid numbers return 400.
"""

from decimal import Decimal
from django.urls import reverse
from rest_framework.test import APITestCase
from market_app.services.profit import calculate_profit, price_stats
from .helpers import register, auth


class Test_profit(APITestCase):
    def test_039_calculate_profit_function(self):
        result = calculate_profit(Decimal("50"), Decimal("100"), Decimal("5"), Decimal("0.10"))
        self.assertEqual(result["fees"], "10.00")
        self.assertEqual(result["estimated_profit"], "35.00")
        self.assertEqual(result["roi_percent"], "70.00")

    def test_040_price_stats(self):
        stats = price_stats([{"price": 10}, {"price": 30}, {"price": 20}])
        self.assertEqual(stats, {"count": 3, "min": 10, "max": 30, "average": 20, "median": 20, "p25": 15, "p75": 25})
        self.assertEqual(price_stats([])["count"], 0)

    def test_112_middle_half_ignores_outlier_editions(self):
        # Eight standard controllers around $50 and one $400 special edition
        prices = [45, 48, 49, 50, 50, 52, 53, 55, 400]
        stats = price_stats([{"price": p} for p in prices])
        self.assertEqual((stats["p25"], stats["p75"]), (49, 53))
        self.assertEqual(stats["max"], 400)
        self.assertEqual(price_stats([{"price": 25}])["p25"], 25)
        self.assertEqual(price_stats([])["p75"], None)

    def test_041_endpoint_defaults(self):
        auth(self.client, register(self.client))
        response = self.client.get(reverse("market_profit"), {"purchase_price": "50", "expected_resale_price": "100"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["fees"], "13.25")
        self.assertEqual(response.json()["estimated_profit"], "36.75")

    def test_042_endpoint_bad_input(self):
        auth(self.client, register(self.client))
        url = reverse("market_profit")
        self.assertEqual(self.client.get(url).status_code, 400)
        self.assertEqual(self.client.get(url, {"purchase_price": "abc", "expected_resale_price": "10"}).status_code, 400)
        self.assertEqual(self.client.get(url, {"purchase_price": "-5", "expected_resale_price": "10"}).status_code, 400)
        self.assertEqual(self.client.get(url, {"purchase_price": "5", "expected_resale_price": "10", "fee_rate": "2"}).status_code, 400)
        for bad in ("Infinity", "NaN", "1e100"):
            with self.subTest(bad=bad):
                self.assertEqual(self.client.get(url, {"purchase_price": bad, "expected_resale_price": "10"}).status_code, 400)
