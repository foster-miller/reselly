"""
User story: As a user, I can see whether Reselly is showing live market data or sample data.

The status endpoint needs a token and reports only booleans, never the API keys.
"""

from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APITestCase
from .helpers import register, auth


class Test_market_status(APITestCase):
  def test_053_requires_token(self):
    self.assertEqual(self.client.get(reverse("market_status")).status_code, 401)

  @override_settings(MARKET_USE_MOCKS=True)
  def test_054_reports_mock_mode(self):
    auth(self.client, register(self.client))
    response = self.client.get(reverse("market_status"))
    self.assertEqual(response.status_code, 200)
    self.assertTrue(response.json()["mock"])

  @override_settings(MARKET_USE_MOCKS=False, EBAY_CLIENT_ID="id", EBAY_CLIENT_SECRET="secret-value",
                     SOLDCOMPS_API_KEY="")
  def test_055_reports_configured_providers_without_leaking_keys(self):
    auth(self.client, register(self.client))
    response = self.client.get(reverse("market_status"))
    body = response.json()
    self.assertFalse(body["mock"])
    self.assertEqual(body["providers"], {"ebay": True, "soldcomps": False, "upcitemdb": True})
    self.assertNotIn("secret-value", response.content.decode())
