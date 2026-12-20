"""
User story: As the system, I reject invalid inventory data.

Negative price, missing field, bad date, an unknown status, or status "sold" without a
sale price, or a sale price on an available item all return 400.
"""

from django.urls import reverse
from rest_framework.test import APITestCase
from .helpers import register, auth, INVENTORY


class Test_inventory_create_fail(APITestCase):
    def test_026_bad_data(self):
        auth(self.client, register(self.client))
        url = reverse("all_inventory")
        missing = {k: v for k, v in INVENTORY.items() if k != "product_name"}
        for body in (
            dict(INVENTORY, purchase_price="-1"),
            missing,
            dict(INVENTORY, date_purchased="not-a-date"),
            dict(INVENTORY, status="sold"),
            dict(INVENTORY, status="lost"),
            dict(INVENTORY, status="available", sale_price="20"),
        ):
            with self.subTest(body=body):
                self.assertEqual(self.client.post(url, data=body, format="json").status_code, 400)
