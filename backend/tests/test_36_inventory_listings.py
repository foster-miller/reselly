"""
User stories: As a reseller, I list one inventory item on several sites. Each listing has its own price,
marketplace fee percent and shipping, and shows the potential profit after that site's fee. Marking the
item sold can record which site it sold on. Everything is private to me.
"""

from decimal import Decimal
from django.urls import reverse
from rest_framework.test import APITestCase
from .helpers import register, auth, INVENTORY

FACEBOOK = {"site": "Facebook Marketplace", "price": "100.00", "fee_percent": "0", "shipping": "0"}
EBAY = {"site": "eBay", "price": "120.00", "fee_percent": "13.25", "shipping": "5.00"}


class Test_inventory_listings(APITestCase):
  def setUp(self):
    auth(self.client, register(self.client))
    # bought at $150 by default; use $40 so the numbers are easy to follow
    self.item = self.client.post(reverse("all_inventory"), {**INVENTORY, "purchase_price": "40.00", "quantity": 2}, format="json").json()
    self.url = reverse("all_listings", args=[self.item["id"]])

  def add(self, body):
    response = self.client.post(self.url, body, format="json")
    self.assertEqual(response.status_code, 201, response.content)
    return response.json()

  def test_140_create_and_list_with_fee_math(self):
    fb = self.add(FACEBOOK)
    ebay = self.add(EBAY)
    # Facebook: 100 - 0 fee - 0 shipping - 40 cost = 60 each, x2 = 120
    self.assertEqual((fb["fee_amount"], fb["profit_each"], fb["potential_profit"]), ("0.00", "60.00", "120.00"))
    # eBay: fee 120 x 13.25% = 15.90; 120 - 15.90 - 5 - 40 = 59.10 each, x2 = 118.20
    self.assertEqual((ebay["fee_amount"], ebay["profit_each"], ebay["potential_profit"]), ("15.90", "59.10", "118.20"))
    rows = self.client.get(self.url).json()
    self.assertEqual([r["site"] for r in rows], ["Facebook Marketplace", "eBay"])

  def test_141_listings_come_with_the_item(self):
    self.add(FACEBOOK)
    item = self.client.get(reverse("an_inventory_item", args=[self.item["id"]])).json()
    self.assertEqual(len(item["listings"]), 1)
    listing = self.client.get(reverse("all_inventory")).json()[0]["listings"][0]
    self.assertEqual(Decimal(listing["potential_profit"]), Decimal("120.00"))

  def test_142_get_put_patch_delete_one(self):
    created = self.add(FACEBOOK)
    one = reverse("a_listing", args=[self.item["id"], created["id"]])
    self.assertEqual(self.client.get(one).json()["site"], "Facebook Marketplace")
    patched = self.client.patch(one, {"price": "110.00"}, format="json")
    self.assertEqual((patched.status_code, patched.json()["profit_each"]), (200, "70.00"))
    put = self.client.put(one, EBAY, format="json")
    self.assertEqual((put.status_code, put.json()["site"]), (200, "eBay"))
    self.assertEqual(self.client.delete(one).status_code, 204)
    self.assertEqual(self.client.get(one).status_code, 404)

  def test_143_profit_follows_the_items_quantity_and_cost(self):
    created = self.add(FACEBOOK)
    self.client.patch(reverse("an_inventory_item", args=[self.item["id"]]), {"quantity": 5}, format="json")
    one = reverse("a_listing", args=[self.item["id"], created["id"]])
    self.assertEqual(self.client.get(one).json()["potential_profit"], "300.00")

  def test_144_bad_data_is_rejected(self):
    bad_bodies = [
      {**FACEBOOK, "fee_percent": "101"},
      {**FACEBOOK, "fee_percent": "-1"},
      {**FACEBOOK, "price": "-5"},
      {**FACEBOOK, "shipping": "-1"},
      {**FACEBOOK, "url": "javascript:alert(1)"},
      {**FACEBOOK, "site": ""},
      {"site": "eBay"},
    ]
    for body in bad_bodies:
      with self.subTest(body=body):
        self.assertEqual(self.client.post(self.url, body, format="json").status_code, 400)

  def test_145_an_item_holds_at_most_twenty_listings(self):
    for n in range(20):
      self.add({**FACEBOOK, "site": f"Site {n}"})
    response = self.client.post(self.url, FACEBOOK, format="json")
    self.assertEqual(response.status_code, 400)

  def test_146_requires_a_token(self):
    created = self.add(FACEBOOK)
    self.client.credentials()
    self.assertEqual(self.client.get(self.url).status_code, 401)
    self.assertEqual(self.client.post(self.url, FACEBOOK, format="json").status_code, 401)
    self.assertEqual(self.client.delete(reverse("a_listing", args=[self.item["id"], created["id"]])).status_code, 401)

  def test_147_other_users_items_and_listings_are_404(self):
    created = self.add(FACEBOOK)
    auth(self.client, register(self.client, "other@example.com"))
    self.assertEqual(self.client.get(self.url).status_code, 404)
    self.assertEqual(self.client.post(self.url, FACEBOOK, format="json").status_code, 404)
    one = reverse("a_listing", args=[self.item["id"], created["id"]])
    for call in (self.client.get, self.client.delete):
      self.assertEqual(call(one).status_code, 404)
    self.assertEqual(self.client.patch(one, {"price": "1"}, format="json").status_code, 404)
    # and a listing id cannot be reached through one of my own items
    mine = self.client.post(reverse("all_inventory"), INVENTORY, format="json").json()
    cross = reverse("a_listing", args=[mine["id"], created["id"]])
    self.assertEqual(self.client.get(cross).status_code, 404)

  def test_148_deleting_the_item_deletes_its_listings(self):
    self.add(FACEBOOK)
    self.client.delete(reverse("an_inventory_item", args=[self.item["id"]]))
    from inventory_app.models import InventoryListing
    self.assertEqual(InventoryListing.objects.count(), 0)

  def test_149_marking_sold_records_the_site(self):
    one = reverse("an_inventory_item", args=[self.item["id"]])
    sold = self.client.patch(one, {"status": "sold", "sale_price": "100.00", "sold_on": "Facebook Marketplace"}, format="json")
    self.assertEqual((sold.status_code, sold.json()["sold_on"]), (200, "Facebook Marketplace"))
    back = self.client.patch(one, {"status": "available"}, format="json")
    self.assertEqual(back.json()["sold_on"], "")

  def test_150_owner_cannot_be_set_by_the_client(self):
    created = self.add({**FACEBOOK, "owner": 999, "item": 999})
    self.assertEqual(created["site"], "Facebook Marketplace")
    self.assertEqual(len(self.client.get(self.url).json()), 1)
