"""
User stories: As a user, my dashboard lists my latest research and what is still in stock so I can
jump back to them. Only my own newest five of each are shown.
"""

from django.urls import reverse
from rest_framework.test import APITestCase
from .helpers import register, auth, INVENTORY, RESEARCH


class Test_dashboard_lists(APITestCase):
  def setUp(self):
    auth(self.client, register(self.client))

  def add_research(self, name, **extra):
    response = self.client.post(reverse("all_research"), {**RESEARCH, "product_name": name, **extra}, format="json")
    self.assertEqual(response.status_code, 201, response.content)

  def add_item(self, name, **extra):
    response = self.client.post(reverse("all_inventory"), {**INVENTORY, "product_name": name, **extra}, format="json")
    self.assertEqual(response.status_code, 201, response.content)

  def test_120_recent_research_is_newest_first_and_capped_at_five(self):
    for n in range(7):
      self.add_research(f"Thing {n}", details=f"v{n}", quantity=2)
    rows = self.client.get(reverse("dashboard")).json()["recent_research"]
    self.assertEqual([r["product_name"] for r in rows], [f"Thing {n}" for n in range(6, 1, -1)])
    self.assertEqual(set(rows[0]), {"id", "product_name", "details", "quantity", "estimated_profit"})
    self.assertEqual((rows[0]["details"], rows[0]["quantity"]), ("v6", 2))

  def test_121_in_stock_lists_only_available_items(self):
    self.add_item("Here", quantity=3)
    self.add_item("Gone", status="sold", sale_price="99.00")
    rows = self.client.get(reverse("dashboard")).json()["in_stock_items"]
    self.assertEqual([r["product_name"] for r in rows], ["Here"])
    self.assertEqual(set(rows[0]), {"id", "product_name", "details", "quantity", "purchase_price"})
    self.assertEqual(rows[0]["quantity"], 3)

  def test_122_in_stock_is_capped_at_five(self):
    for n in range(6):
      self.add_item(f"Item {n}")
    self.assertEqual(len(self.client.get(reverse("dashboard")).json()["in_stock_items"]), 5)

  def test_123_other_users_rows_never_appear(self):
    self.add_research("Mine")
    self.add_item("Mine too")
    auth(self.client, register(self.client, "other@example.com"))
    body = self.client.get(reverse("dashboard")).json()
    self.assertEqual((body["recent_research"], body["in_stock_items"]), ([], []))

  def test_124_requires_a_token(self):
    self.client.credentials()
    self.assertEqual(self.client.get(reverse("dashboard")).status_code, 401)
