"""
User story: As a reseller, I want to view, edit and delete one of my saved researches.

GET 200, PUT 200 (full), PATCH 200 (partial, profit recomputed), DELETE 204 then GET 404.
"""

from django.urls import reverse
from rest_framework.test import APITestCase
from .helpers import register, auth, RESEARCH


class Test_research_detail(APITestCase):
    def setUp(self):
        auth(self.client, register(self.client))
        self.id = self.client.post(reverse("all_research"), data=RESEARCH, format="json").json()["id"]
        self.url = reverse("a_research", args=[self.id])

    def test_018_get(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["product_name"], "Nintendo Switch")

    def test_019_put(self):
        response = self.client.put(self.url, data=dict(RESEARCH, product_name="Switch OLED"), format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["product_name"], "Switch OLED")

    def test_020_patch_recomputes_profit(self):
        response = self.client.patch(self.url, data={"expected_resale_price": "250.00"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["estimated_profit"], "100.00")

    def test_021_delete(self):
        self.assertEqual(self.client.delete(self.url).status_code, 204)
        self.assertEqual(self.client.get(self.url).status_code, 404)

    def test_022_not_found(self):
        self.assertEqual(self.client.get(reverse("a_research", args=[9999])).status_code, 404)
