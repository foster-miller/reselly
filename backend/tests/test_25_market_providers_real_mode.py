"""
User story: As the system, I call external APIs safely and cache their responses.

With mock mode off and requests.get mocked: a second identical search is served from the cache
(no second HTTP call), an upstream failure returns 502, a missing key returns 503, and
nothing is cached after a failure. The UPC endpoint validates the barcode and maps the result.
"""

from unittest.mock import patch, MagicMock
import requests
from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APITestCase
from .helpers import register, auth

LOCMEM = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}

EBAY_BODY = {"itemSummaries": [{
    "title": "Switch", "price": {"value": "199.99", "currency": "USD"}, "condition": "Used",
    "itemWebUrl": "https://ebay.example/1", "image": {"imageUrl": "https://img.example/1.jpg"},
}]}


def fake_response(body, status=200):
    response = MagicMock()
    response.status_code = status
    response.json.return_value = body
    response.raise_for_status.return_value = None
    return response


@override_settings(MARKET_USE_MOCKS=False, CACHES=LOCMEM, EBAY_CLIENT_ID="id", EBAY_CLIENT_SECRET="secret")
class Test_market_real_mode(APITestCase):
    def setUp(self):
        cache.clear()
        auth(self.client, register(self.client))

    @patch("market_app.services.ebay.requests.post")
    @patch("market_app.services.ebay.requests.get")
    def test_043_active_is_cached(self, mock_get, mock_post):
        mock_post.return_value = fake_response({"access_token": "tok", "expires_in": 7200})
        mock_get.return_value = fake_response(EBAY_BODY)
        first = self.client.get(reverse("market_active"), {"q": "switch"})
        second = self.client.get(reverse("market_active"), {"q": "Switch"})
        with self.subTest():
            self.assertEqual(first.status_code, 200)
            self.assertEqual(first.json()["listings"][0]["price"], 199.99)
            self.assertEqual(second.json()["listings"], first.json()["listings"])
        self.assertEqual(mock_get.call_count, 1)
        self.assertEqual(mock_post.call_count, 1)

    @patch("market_app.services.ebay.requests.post")
    @patch("market_app.services.ebay.requests.get")
    def test_044_upstream_failure_is_502_and_not_cached(self, mock_get, mock_post):
        mock_post.return_value = fake_response({"access_token": "tok", "expires_in": 7200})
        mock_get.side_effect = requests.ConnectionError("down")
        self.assertEqual(self.client.get(reverse("market_active"), {"q": "switch"}).status_code, 502)
        mock_get.side_effect = None
        mock_get.return_value = fake_response(EBAY_BODY)
        self.assertEqual(self.client.get(reverse("market_active"), {"q": "switch"}).status_code, 200)

    @override_settings(EBAY_CLIENT_ID="", EBAY_CLIENT_SECRET="")
    def test_045_missing_keys_is_503(self):
        self.assertEqual(self.client.get(reverse("market_active"), {"q": "switch"}).status_code, 503)

    @override_settings(SOLDCOMPS_API_KEY="sc_test")
    @patch("market_app.services.soldcomps.requests.get")
    def test_049_soldcomps_maps_response_and_caches(self, mock_get):
        mock_get.return_value = fake_response({"items": [
            {"title": "Switch", "soldPrice": "180.50", "soldCurrency": "USD", "condition": "Pre-Owned",
             "url": "https://ebay.example/2", "thumbnailUrl": "https://img.example/2.jpg", "endedAt": "2026-12-01"},
            {"title": "No price", "soldPrice": None},
        ]})
        first = self.client.get(reverse("market_sold"), {"q": "switch"})
        self.client.get(reverse("market_sold"), {"q": "switch"})
        with self.subTest():
            self.assertEqual(first.status_code, 200)
            self.assertEqual(len(first.json()["listings"]), 1)
            self.assertEqual(first.json()["listings"][0], {
                "title": "Switch", "price": 180.5, "currency": "USD", "condition": "Pre-Owned",
                "url": "https://ebay.example/2", "image": "https://img.example/2.jpg", "sold_date": "2026-12-01",
            })
        self.assertEqual(mock_get.call_count, 1)
        _, kwargs = mock_get.call_args
        self.assertEqual(kwargs["headers"]["Authorization"], "Bearer sc_test")
        self.assertEqual(kwargs["params"]["keyword"], "switch")

    @override_settings(SOLDCOMPS_API_KEY="sc_test")
    @patch("market_app.services.soldcomps.requests.get")
    def test_050_soldcomps_quota_and_bad_key(self, mock_get):
        mock_get.return_value = fake_response({}, status=429)
        self.assertEqual(self.client.get(reverse("market_sold"), {"q": "switch"}).status_code, 503)
        mock_get.return_value = fake_response({}, status=401)
        self.assertEqual(self.client.get(reverse("market_sold"), {"q": "switch"}).status_code, 503)

    @override_settings(SOLDCOMPS_API_KEY="")
    def test_051_soldcomps_not_configured(self):
        self.assertEqual(self.client.get(reverse("market_sold"), {"q": "switch"}).status_code, 503)

    @override_settings(SOLDCOMPS_API_KEY="")
    def test_046_search_survives_one_provider_failing(self):
        with patch("market_app.services.ebay.requests.post") as mock_post, \
             patch("market_app.services.ebay.requests.get") as mock_get:
            mock_post.return_value = fake_response({"access_token": "tok", "expires_in": 7200})
            mock_get.return_value = fake_response(EBAY_BODY)
            response = self.client.get(reverse("market_search"), {"q": "switch"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["active"]["stats"]["count"], 1)
        self.assertIsNone(response.json()["sold"])
        self.assertIn("sold", response.json()["errors"])

    @patch("market_app.services.upcitemdb.requests.get")
    def test_047_upc_lookup(self, mock_get):
        mock_get.return_value = fake_response({"items": [{"title": "Widget", "brand": "Acme", "category": "Tools", "images": ["i.jpg"]}]})
        response = self.client.get(reverse("market_upc", args=["012345678905"]))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["title"], "Widget")

    @patch("market_app.services.upcitemdb.requests.get")
    def test_048_upc_validation_and_not_found(self, mock_get):
        self.assertEqual(self.client.get(reverse("market_upc", args=["abc"])).status_code, 400)
        self.assertEqual(self.client.get(reverse("market_upc", args=["١٢٣٤٥٦٧٨"])).status_code, 400)
        self.assertEqual(self.client.get(reverse("market_search"), {"q": "x" * 101}).status_code, 400)
        mock_get.return_value = fake_response({"items": []})
        self.assertEqual(self.client.get(reverse("market_upc", args=["012345678905"])).status_code, 404)

    @override_settings(UPCITEMDB_API_KEY="bad-key")
    @patch("market_app.services.upcitemdb.requests.get")
    def test_052_upc_falls_back_to_trial_when_key_rejected(self, mock_get):
        mock_get.side_effect = [
            fake_response({"code": "AUTH_ERR"}, status=401),
            fake_response({"items": [{"title": "Widget", "brand": "Acme", "category": "Tools", "images": []}]}),
        ]
        response = self.client.get(reverse("market_upc", args=["012345678905"]))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["title"], "Widget")
        self.assertEqual(mock_get.call_count, 2)
        self.assertIn("trial", mock_get.call_args_list[1].args[0])

    @patch("market_app.services.upcitemdb.requests.get")
    def test_099_upc_maps_upstream_statuses_to_clear_errors(self, mock_get):
        expected = {429: 503, 400: 400, 404: 404, 500: 502}
        for upstream, ours in expected.items():
            with self.subTest(upstream=upstream):
                cache.clear()
                mock_get.return_value = fake_response({"code": "X"}, status=upstream)
                mock_get.return_value.raise_for_status.side_effect = (
                    requests.HTTPError("boom") if upstream >= 400 else None
                )
                response = self.client.get(reverse("market_upc", args=["012345678905"]))
                self.assertEqual(response.status_code, ours)
