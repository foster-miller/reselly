"""
User story: As a user, I see totals for my business on a dashboard.

Spending, revenue, realized profit, stock, average profit and best/worst flips are calculated from
my own inventory only.
"""

from django.urls import reverse
from rest_framework.test import APITestCase
from .helpers import register, auth, INVENTORY, RESEARCH


def add(client, name, price, sale=None):
  body = {**INVENTORY, "product_name": name, "purchase_price": price}
  if sale is not None:
    body.update({"status": "sold", "sale_price": sale})
  response = client.post(reverse("all_inventory"), body, format="json")
  assert response.status_code == 201, response.content


class Test_dashboard(APITestCase):
  def setUp(self):
    auth(self.client, register(self.client))

  def test_072_empty_dashboard_is_zeros_and_nulls(self):
    response = self.client.get(reverse("dashboard"))
    self.assertEqual(response.status_code, 200)
    self.assertEqual(response.json(), {
      "total_spent": "0.00", "revenue": "0.00", "realized_profit": "0.00", "items_sold": 0,
      "items_in_stock": 0, "stock_cost": "0.00", "average_profit": None,
      "best_flip": None, "worst_flip": None, "research_count": 0,
      "recent_research": [], "in_stock_items": [],
    })

  def test_073_totals_with_sold_and_available_items(self):
    add(self.client, "Winner", "100.00", "150.00")
    add(self.client, "Loser", "40.00", "30.00")
    add(self.client, "Still here", "25.00")
    self.client.post(reverse("all_research"), RESEARCH, format="json")
    body = self.client.get(reverse("dashboard")).json()
    self.assertEqual(body["total_spent"], "165.00")
    self.assertEqual(body["revenue"], "180.00")
    self.assertEqual(body["realized_profit"], "40.00")
    self.assertEqual(body["items_sold"], 2)
    self.assertEqual(body["items_in_stock"], 1)
    self.assertEqual(body["stock_cost"], "25.00")
    self.assertEqual(body["average_profit"], "20.00")
    self.assertEqual(body["best_flip"]["product_name"], "Winner")
    self.assertEqual(body["best_flip"]["profit"], "50.00")
    self.assertEqual(body["worst_flip"]["product_name"], "Loser")
    self.assertEqual(body["worst_flip"]["profit"], "-10.00")
    self.assertEqual(body["research_count"], 1)

  def test_074_only_unsold_items_means_no_profit_figures(self):
    add(self.client, "Still here", "25.00")
    body = self.client.get(reverse("dashboard")).json()
    self.assertEqual(body["realized_profit"], "0.00")
    self.assertIsNone(body["average_profit"])
    self.assertIsNone(body["best_flip"])

  def test_075_other_users_data_is_not_counted(self):
    add(self.client, "Mine", "10.00", "20.00")
    auth(self.client, register(self.client, email="other@fr.com"))
    add(self.client, "Theirs", "500.00", "900.00")
    body = self.client.get(reverse("dashboard")).json()
    self.assertEqual(body["total_spent"], "500.00")
    auth(self.client, register(self.client, email="third@fr.com"))
    self.assertEqual(self.client.get(reverse("dashboard")).json()["total_spent"], "0.00")

  def test_076_dashboard_requires_token(self):
    self.client.credentials()
    self.assertEqual(self.client.get(reverse("dashboard")).status_code, 401)
