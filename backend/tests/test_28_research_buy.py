"""
User story: As a user, I can move a saved research entry into inventory ("I bought this").

The entry leaves Research. The new item copies name, category, quantity and source, defaults the purchase price to the target price and the date
to today, and starts as available. Only my own research can be converted.
"""

from datetime import date
from django.urls import reverse
from rest_framework.test import APITestCase
from .helpers import register, auth, RESEARCH


class Test_research_buy(APITestCase):
  def setUp(self):
    auth(self.client, register(self.client))
    self.research = self.client.post(reverse("all_research"), RESEARCH, format="json").json()
    self.url = reverse("research_buy", args=[self.research["id"]])

  def test_064_buy_creates_available_inventory_item_with_defaults(self):
    response = self.client.post(self.url)
    self.assertEqual(response.status_code, 201)
    body = response.json()
    self.assertEqual(body["product_name"], RESEARCH["product_name"])
    self.assertEqual(body["category"], RESEARCH["category"])
    self.assertEqual(body["purchase_price"], RESEARCH["target_purchase_price"])
    self.assertEqual(body["date_purchased"], date.today().isoformat())
    self.assertEqual(body["status"], "available")
    self.assertIsNone(body["sale_price"])
    inventory = self.client.get(reverse("all_inventory")).json()
    self.assertEqual([row["id"] for row in inventory], [body["id"]])

  def test_065_buy_accepts_actual_price_and_date(self):
    response = self.client.post(self.url, {"purchase_price": "139.50", "date_purchased": "2026-11-30"}, format="json")
    self.assertEqual(response.status_code, 201)
    self.assertEqual(response.json()["purchase_price"], "139.50")
    self.assertEqual(response.json()["date_purchased"], "2026-11-30")

  def test_066_buy_moves_the_entry_out_of_research(self):
    self.client.post(self.url)
    self.assertEqual(self.client.get(reverse("a_research", args=[self.research["id"]])).status_code, 404)
    self.assertEqual(self.client.get(reverse("all_research")).json(), [])

  def test_067_buy_rejects_bad_price(self):
    for bad in ("-5", "abc", "99999999999"):
      with self.subTest(price=bad):
        response = self.client.post(self.url, {"purchase_price": bad}, format="json")
        self.assertEqual(response.status_code, 400)
    self.assertEqual(self.client.get(reverse("all_inventory")).json(), [])

  def test_068_buy_cannot_set_sold_status_or_sale_price(self):
    response = self.client.post(self.url, {"status": "sold", "sale_price": "500.00"}, format="json")
    self.assertEqual(response.status_code, 201)
    self.assertEqual(response.json()["status"], "available")
    self.assertIsNone(response.json()["sale_price"])

  def test_069_buy_requires_token(self):
    self.client.credentials()
    self.assertEqual(self.client.post(self.url).status_code, 401)

  def test_070_buy_other_users_research_is_404(self):
    auth(self.client, register(self.client, email="other@fr.com"))
    self.assertEqual(self.client.post(self.url).status_code, 404)
    self.assertEqual(self.client.get(reverse("all_inventory")).json(), [])

  def test_071_buy_unknown_research_is_404(self):
    self.assertEqual(self.client.post(reverse("research_buy", args=[99999])).status_code, 404)

  def test_095_buy_with_a_non_object_body_is_400_not_500(self):
    response = self.client.post(self.url, ["not", "an", "object"], format="json")
    self.assertEqual(response.status_code, 400)
    self.assertEqual(self.client.get(reverse("all_inventory")).json(), [])
