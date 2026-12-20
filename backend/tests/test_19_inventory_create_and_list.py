"""
User story: As a reseller, I want to add items to my inventory and filter them.

POST to "all_inventory" returns 201; new items default to status "available" with no sale price.
GET lists only my items and supports ?status= and ?category=. Without a token: 401.
"""

from django.urls import reverse
from rest_framework.test import APITestCase
from .helpers import register, auth, INVENTORY


class Test_inventory_create_and_list(APITestCase):
    def test_024_create_defaults_and_list(self):
        auth(self.client, register(self.client))
        response = self.client.post(reverse("all_inventory"), data=INVENTORY, format="json")
        with self.subTest():
            self.assertEqual(response.status_code, 201)
            self.assertEqual(response.json()["status"], "available")
            self.assertIsNone(response.json()["sale_price"])
            self.assertIsNone(response.json()["actual_profit"])
        sold = dict(INVENTORY, category="Books", status="sold", sale_price="20")
        self.client.post(reverse("all_inventory"), data=sold, format="json")
        url = reverse("all_inventory")
        self.assertEqual(len(self.client.get(url).json()), 2)
        self.assertEqual(len(self.client.get(url + "?status=sold").json()), 1)
        self.assertEqual(len(self.client.get(url + "?category=video games").json()), 1)

    def test_025_no_token(self):
        self.assertEqual(self.client.get(reverse("all_inventory")).status_code, 401)
        self.assertEqual(self.client.post(reverse("all_inventory"), data=INVENTORY, format="json").status_code, 401)
