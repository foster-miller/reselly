"""
User stories: As a user, I record how many units I am researching or bought, and where the item is
listed (e.g. "Facebook Marketplace" with an optional link and address). Buying moves everything
over to inventory. Prices are per unit, so profit and dashboard totals scale with quantity.
"""

from decimal import Decimal
from django.urls import reverse
from rest_framework.test import APITestCase
from .helpers import register, auth, RESEARCH, INVENTORY

SOURCE = {
  "source": "Facebook Marketplace",
  "source_url": "https://www.facebook.com/marketplace/item/123",
  "source_address": "12 Main St, Springfield",
}


class Test_quantity_and_source(APITestCase):
  def setUp(self):
    auth(self.client, register(self.client))

  def research(self, **extra):
    response = self.client.post(reverse("all_research"), {**RESEARCH, **extra}, format="json")
    self.assertEqual(response.status_code, 201, response.content)
    return response.json()

  def test_100_defaults_are_one_unit_and_no_source(self):
    body = self.research()
    self.assertEqual(body["quantity"], 1)
    self.assertEqual((body["source"], body["source_url"], body["source_address"]), ("", "", ""))

  def test_101_research_saves_source_with_optional_link_and_address(self):
    body = self.research(**SOURCE)
    for key, value in SOURCE.items():
      self.assertEqual(body[key], value)
    only_name = self.research(source="OfferUp")
    self.assertEqual((only_name["source"], only_name["source_url"]), ("OfferUp", ""))

  def test_102_estimated_profit_scales_with_quantity(self):
    body = self.research(quantity=3)  # (210 - 150) x 3
    self.assertEqual(Decimal(body["estimated_profit"]), Decimal("180.00"))

  def test_103_bad_quantity_is_rejected(self):
    for bad in (0, -1, "abc", 10001, 1.5):
      with self.subTest(quantity=bad):
        response = self.client.post(reverse("all_research"), {**RESEARCH, "quantity": bad}, format="json")
        self.assertEqual(response.status_code, 400)

  def test_104_source_link_must_be_a_real_web_address(self):
    for bad in ("javascript:alert(1)", "not a url", "ftp://example.com/x"):
      with self.subTest(url=bad):
        response = self.client.post(reverse("all_research"), {**RESEARCH, "source_url": bad}, format="json")
        self.assertEqual(response.status_code, 400)

  def test_105_buy_moves_quantity_and_source_to_inventory(self):
    entry = self.research(quantity=3, **SOURCE)
    response = self.client.post(reverse("research_buy", args=[entry["id"]]), {"purchase_price": "140.00"}, format="json")
    self.assertEqual(response.status_code, 201)
    item = response.json()
    self.assertEqual(item["quantity"], 3)
    self.assertEqual(item["purchase_price"], "140.00")
    for key, value in SOURCE.items():
      self.assertEqual(item[key], value)
    self.assertEqual(self.client.get(reverse("all_research")).json(), [])

  def test_106_buy_can_change_quantity_and_source(self):
    entry = self.research(quantity=3, **SOURCE)
    response = self.client.post(
      reverse("research_buy", args=[entry["id"]]), {"quantity": 2, "source": "Garage sale"}, format="json"
    )
    self.assertEqual(response.json()["quantity"], 2)
    self.assertEqual(response.json()["source"], "Garage sale")

  def test_107_failed_buy_keeps_the_research_entry(self):
    entry = self.research()
    response = self.client.post(reverse("research_buy", args=[entry["id"]]), {"quantity": 0}, format="json")
    self.assertEqual(response.status_code, 400)
    self.assertEqual(len(self.client.get(reverse("all_research")).json()), 1)
    self.assertEqual(self.client.get(reverse("all_inventory")).json(), [])

  def test_108_inventory_profit_scales_with_quantity(self):
    created = self.client.post(reverse("all_inventory"), {**INVENTORY, "quantity": 4, **SOURCE}, format="json").json()
    self.assertEqual(created["source"], "Facebook Marketplace")
    sold = self.client.patch(reverse("an_inventory_item", args=[created["id"]]), {"status": "sold", "sale_price": "200.00"}, format="json")
    self.assertEqual(Decimal(sold.json()["actual_profit"]), Decimal("200.00"))  # (200 - 150) x 4

  def test_109_dashboard_multiplies_by_quantity_and_counts_units(self):
    self.client.post(reverse("all_inventory"), {**INVENTORY, "quantity": 3, "purchase_price": "10.00"}, format="json")
    sold = self.client.post(reverse("all_inventory"), {**INVENTORY, "quantity": 2, "purchase_price": "20.00"}, format="json").json()
    self.client.patch(reverse("an_inventory_item", args=[sold["id"]]), {"status": "sold", "sale_price": "50.00"}, format="json")
    body = self.client.get(reverse("dashboard")).json()
    self.assertEqual(body["total_spent"], "70.00")      # 3x10 + 2x20
    self.assertEqual(body["revenue"], "100.00")         # 2x50
    self.assertEqual(body["realized_profit"], "60.00")  # 100 - 40
    self.assertEqual((body["items_sold"], body["items_in_stock"]), (2, 3))
    self.assertEqual(body["stock_cost"], "30.00")
    self.assertEqual(body["average_profit"], "30.00")
    self.assertEqual(body["best_flip"]["profit"], "60.00")

  def test_110_search_matches_the_source_name(self):
    self.research(source="Facebook Marketplace")
    self.research(product_name="Other thing", source="Garage sale")
    found = self.client.get(reverse("all_research"), {"search": "facebook"}).json()
    self.assertEqual([row["source"] for row in found], ["Facebook Marketplace"])

  def test_111_can_sort_by_quantity(self):
    self.research(quantity=2)
    self.research(quantity=5)
    rows = self.client.get(reverse("all_research"), {"ordering": "-quantity"}).json()
    self.assertEqual([row["quantity"] for row in rows], [5, 2])
