"""
User story: As a user, I can see my recent searches and barcode scans, re-run them, and clear them.

Successful searches and lookups are remembered (newest first, repeats move to the top, at most 50 kept
per user). Failed requests are not recorded. History is private to each user.
"""

from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APITestCase
from market_app.models import SearchHistory
from market_app.services import history
from user_app.models import Client
from .helpers import register, auth


@override_settings(MARKET_USE_MOCKS=True)
class Test_search_history(APITestCase):
  def setUp(self):
    auth(self.client, register(self.client))

  def entries(self):
    response = self.client.get(reverse("market_history"))
    self.assertEqual(response.status_code, 200)
    return response.json()

  def test_086_search_and_upc_lookup_are_recorded_newest_first(self):
    self.client.get(reverse("market_search"), {"q": "switch"})
    self.client.get(reverse("market_upc", args=["012345678905"]))
    entries = self.entries()
    self.assertEqual([(e["kind"], e["query"]) for e in entries], [("upc", "012345678905"), ("search", "switch")])
    self.assertTrue(entries[0]["title"])  # barcode entries remember the product title

  def test_087_repeating_a_search_moves_it_to_the_top_without_duplicating(self):
    self.client.get(reverse("market_search"), {"q": "switch"})
    self.client.get(reverse("market_search"), {"q": "zelda"})
    self.client.get(reverse("market_search"), {"q": "SWITCH"})
    self.assertEqual([e["query"] for e in self.entries()], ["SWITCH", "zelda"])

  def test_088_failed_requests_are_not_recorded(self):
    self.client.get(reverse("market_search"))  # missing q
    self.client.get(reverse("market_search"), {"q": "x" * 101})
    self.client.get(reverse("market_upc", args=["abc"]))
    self.assertEqual(self.entries(), [])

  def test_089_list_returns_at_most_20_and_storage_is_capped_at_50(self):
    user = Client.objects.get(email="fr@fr.com")
    for i in range(55):
      history.record(user, "search", f"query {i}")
    self.assertEqual(SearchHistory.objects.filter(owner=user).count(), 50)
    entries = self.entries()
    self.assertEqual(len(entries), 20)
    self.assertEqual(entries[0]["query"], "query 54")  # newest kept, oldest dropped
    self.assertFalse(SearchHistory.objects.filter(owner=user, query="query 0").exists())

  def test_090_delete_one_entry(self):
    self.client.get(reverse("market_search"), {"q": "switch"})
    entry_id = self.entries()[0]["id"]
    self.assertEqual(self.client.delete(reverse("market_history_entry", args=[entry_id])).status_code, 204)
    self.assertEqual(self.entries(), [])

  def test_091_clear_all_only_clears_my_history(self):
    self.client.get(reverse("market_search"), {"q": "switch"})
    auth(self.client, register(self.client, email="other@fr.com"))
    self.client.get(reverse("market_search"), {"q": "zelda"})
    self.assertEqual(self.client.delete(reverse("market_history")).status_code, 204)
    self.assertEqual(self.entries(), [])
    auth(self.client, register(self.client, email="fr@other.com"))
    self.assertEqual(SearchHistory.objects.count(), 1)  # the first user's entry is untouched

  def test_092_history_is_private(self):
    self.client.get(reverse("market_search"), {"q": "switch"})
    entry_id = self.entries()[0]["id"]
    auth(self.client, register(self.client, email="other@fr.com"))
    self.assertEqual(self.entries(), [])
    self.assertEqual(self.client.delete(reverse("market_history_entry", args=[entry_id])).status_code, 404)
    self.assertEqual(SearchHistory.objects.count(), 1)

  def test_093_unknown_entry_is_404(self):
    self.assertEqual(self.client.delete(reverse("market_history_entry", args=[99999])).status_code, 404)

  def test_094_history_requires_token(self):
    self.client.credentials()
    self.assertEqual(self.client.get(reverse("market_history")).status_code, 401)
    self.assertEqual(self.client.delete(reverse("market_history")).status_code, 401)
    self.assertEqual(self.client.delete(reverse("market_history_entry", args=[1])).status_code, 401)
