"""
User story: As a reseller, I want to view, edit, mark as sold, and delete an inventory item.

GET 200, PUT 200, PATCH to sold with a sale price 200 (actual_profit computed),
PATCH to sold without a sale price 400, PATCH back to available clears the sale price,
DELETE 204 then GET 404.
"""

from django.urls import reverse
from rest_framework.test import APITestCase
from .helpers import register, auth, INVENTORY


class Test_inventory_detail(APITestCase):
    def setUp(self):
        auth(self.client, register(self.client))
        self.id = self.client.post(reverse("all_inventory"), data=INVENTORY, format="json").json()["id"]
        self.url = reverse("an_inventory_item", args=[self.id])

    def test_027_get(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["product_name"], "Nintendo Switch")

    def test_028_put(self):
        response = self.client.put(self.url, data=dict(INVENTORY, product_name="Switch OLED"), format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["product_name"], "Switch OLED")

    def test_029_mark_sold(self):
        response = self.client.patch(self.url, data={"status": "sold", "sale_price": "210.00"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["actual_profit"], "60.00")

    def test_030_mark_sold_needs_price(self):
        self.assertEqual(self.client.patch(self.url, data={"status": "sold"}, format="json").status_code, 400)

    def test_031_back_to_available_clears_price(self):
        self.client.patch(self.url, data={"status": "sold", "sale_price": "210.00"}, format="json")
        response = self.client.patch(self.url, data={"status": "available"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertIsNone(response.json()["sale_price"])

    def test_032_delete(self):
        self.assertEqual(self.client.delete(self.url).status_code, 204)
        self.assertEqual(self.client.get(self.url).status_code, 404)

    def test_033_not_found(self):
        self.assertEqual(self.client.get(reverse("an_inventory_item", args=[9999])).status_code, 404)
