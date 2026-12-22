"""
User story: As a user, I can search and sort my saved research and my inventory.

?search= matches the product name (case-insensitive), ?ordering= accepts only known fields
(a leading '-' means descending), bad values return 400, and other users' items never appear.
"""

from django.urls import reverse
from rest_framework.test import APITestCase
from .helpers import register, auth, RESEARCH, INVENTORY


def research(name, target, resale):
  return {**RESEARCH, "product_name": name, "target_purchase_price": target, "expected_resale_price": resale}


def item(name, price):
  return {**INVENTORY, "product_name": name, "purchase_price": price}


class Test_list_search_and_sort(APITestCase):
  def setUp(self):
    auth(self.client, register(self.client))
    for name, target, resale in [("Zelda Game", "20.00", "50.00"), ("Mario Kart", "30.00", "45.00"), ("Switch Dock", "25.00", "80.00")]:
      self.client.post(reverse("all_research"), research(name, target, resale), format="json")
    for name, price in [("Zelda Game", "20.00"), ("Mario Kart", "30.00"), ("Switch Dock", "25.00")]:
      self.client.post(reverse("all_inventory"), item(name, price), format="json")

  def names(self, url_name, **params):
    response = self.client.get(reverse(url_name), params)
    self.assertEqual(response.status_code, 200)
    return [row["product_name"] for row in response.json()]

  def test_056_research_search_is_case_insensitive_contains(self):
    self.assertEqual(self.names("all_research", search="mario"), ["Mario Kart"])
    self.assertEqual(self.names("all_research", search="GAME"), ["Zelda Game"])
    self.assertEqual(self.names("all_research", search="nothing-matches"), [])

  def test_057_research_ordering_ascending_and_descending(self):
    self.assertEqual(self.names("all_research", ordering="product_name"), ["Mario Kart", "Switch Dock", "Zelda Game"])
    self.assertEqual(self.names("all_research", ordering="-estimated_profit"), ["Switch Dock", "Zelda Game", "Mario Kart"])

  def test_058_research_search_and_filter_combine(self):
    self.assertEqual(self.names("all_research", search="a", ordering="-target_purchase_price"), ["Mario Kart", "Zelda Game"])

  def test_059_inventory_search_and_ordering(self):
    self.assertEqual(self.names("all_inventory", search="dock"), ["Switch Dock"])
    self.assertEqual(self.names("all_inventory", ordering="-purchase_price"), ["Mario Kart", "Switch Dock", "Zelda Game"])
    self.assertEqual(self.names("all_inventory", ordering="purchase_price"), ["Zelda Game", "Switch Dock", "Mario Kart"])

  def test_060_invalid_ordering_is_400(self):
    for url_name in ("all_research", "all_inventory"):
      for bad in ("owner", "password", "--id", "id;drop table", "owner__password"):
        with self.subTest(url_name=url_name, ordering=bad):
          response = self.client.get(reverse(url_name), {"ordering": bad})
          self.assertEqual(response.status_code, 400)
          self.assertIn("ordering", response.json())

  def test_061_overlong_search_is_400(self):
    self.assertEqual(self.client.get(reverse("all_research"), {"search": "x" * 101}).status_code, 400)
    self.assertEqual(self.client.get(reverse("all_inventory"), {"search": "x" * 101}).status_code, 400)

  def test_062_search_never_shows_other_users_items(self):
    auth(self.client, register(self.client, email="other@fr.com"))
    self.assertEqual(self.names("all_research", search="zelda"), [])
    self.assertEqual(self.names("all_inventory", search="zelda"), [])

  def test_063_search_requires_token(self):
    self.client.credentials()
    self.assertEqual(self.client.get(reverse("all_research"), {"search": "x"}).status_code, 401)
    self.assertEqual(self.client.get(reverse("all_inventory"), {"search": "x"}).status_code, 401)
