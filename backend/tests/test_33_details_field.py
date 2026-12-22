"""
User stories: As a user, I add optional details (edition, model, color, size) to research and
inventory so similar items stay distinguishable. Buying carries the details over, and the list
search finds them.
"""

from django.urls import reverse
from rest_framework.test import APITestCase
from .helpers import register, auth, RESEARCH, INVENTORY


class Test_details_field(APITestCase):
  def setUp(self):
    auth(self.client, register(self.client))

  def test_110_details_default_to_empty(self):
    body = self.client.post(reverse("all_research"), RESEARCH, format="json").json()
    self.assertEqual(body["details"], "")

  def test_111_research_and_inventory_store_details(self):
    r = self.client.post(reverse("all_research"), {**RESEARCH, "details": "OLED, white"}, format="json")
    self.assertEqual((r.status_code, r.json()["details"]), (201, "OLED, white"))
    i = self.client.post(reverse("all_inventory"), {**INVENTORY, "details": "Size L"}, format="json")
    self.assertEqual((i.status_code, i.json()["details"]), (201, "Size L"))

  def test_112_details_too_long_is_rejected(self):
    response = self.client.post(reverse("all_research"), {**RESEARCH, "details": "x" * 201}, format="json")
    self.assertEqual(response.status_code, 400)

  def test_113_buy_carries_details_over(self):
    entry = self.client.post(reverse("all_research"), {**RESEARCH, "details": "OLED, white"}, format="json").json()
    response = self.client.post(reverse("research_buy", args=[entry["id"]]), {"purchase_price": "140.00"}, format="json")
    self.assertEqual((response.status_code, response.json()["details"]), (201, "OLED, white"))

  def test_114_search_matches_details(self):
    self.client.post(reverse("all_research"), {**RESEARCH, "details": "Zelda edition"}, format="json")
    hit = self.client.get(reverse("all_research"), {"search": "zelda"}).json()
    miss = self.client.get(reverse("all_research"), {"search": "nomatch"}).json()
    self.assertEqual((len(hit), len(miss)), (1, 0))
