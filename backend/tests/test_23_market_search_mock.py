"""
User story: As a reseller, I want to search a product and compare active listings with sold prices.

With mock mode on, GET "market_search" with ?q= returns 200 with "active" and "sold" sections,
each with listings and price stats. A missing q returns 400. No token returns 401.
The separate "market_active" and "market_sold" endpoints return listings and stats too.
"""

from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APITestCase
from .helpers import register, auth

LOCMEM = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}


@override_settings(MARKET_USE_MOCKS=True, CACHES=LOCMEM)
class Test_market_search_mock(APITestCase):
    def setUp(self):
        cache.clear()
        auth(self.client, register(self.client))

    def test_035_search_returns_both_sections(self):
        response = self.client.get(reverse("market_search"), {"q": "nintendo switch"})
        self.assertEqual(response.status_code, 200)
        body = response.json()
        with self.subTest():
            self.assertEqual(body["query"], "nintendo switch")
            self.assertEqual(body["active"]["stats"]["count"], 6)
            self.assertEqual(body["sold"]["stats"]["count"], 6)
        # active listings should price above sold ones in the mock data
        self.assertGreater(body["active"]["stats"]["average"], body["sold"]["stats"]["average"])

    def test_036_missing_query(self):
        self.assertEqual(self.client.get(reverse("market_search")).status_code, 400)
        self.assertEqual(self.client.get(reverse("market_search"), {"q": "  "}).status_code, 400)

    def test_037_active_and_sold_endpoints(self):
        active = self.client.get(reverse("market_active"), {"q": "lego"}).json()
        sold = self.client.get(reverse("market_sold"), {"q": "lego"}).json()
        self.assertEqual(len(active["listings"]), 6)
        self.assertIsNone(active["listings"][0]["sold_date"])
        self.assertIsNotNone(sold["listings"][0]["sold_date"])

    def test_038_requires_token(self):
        self.client.credentials()
        for name in ("market_search", "market_active", "market_sold", "market_profit"):
            with self.subTest(name=name):
                self.assertEqual(self.client.get(reverse(name), {"q": "x"}).status_code, 401)
