"""
User story: As a reseller, I want my inventory to be private.

Another user cannot get, change or delete my item (404) and never sees it in their list.
"""

from django.urls import reverse
from rest_framework.test import APITestCase
from .helpers import register, auth, INVENTORY


class Test_inventory_ownership(APITestCase):
    def test_034_other_user_cannot_access(self):
        auth(self.client, register(self.client, "a@a.com"))
        item_id = self.client.post(reverse("all_inventory"), data=INVENTORY, format="json").json()["id"]
        url = reverse("an_inventory_item", args=[item_id])

        auth(self.client, register(self.client, "b@b.com"))
        self.assertEqual(self.client.get(url).status_code, 404)
        self.assertEqual(self.client.patch(url, data={"category": "x"}, format="json").status_code, 404)
        self.assertEqual(self.client.delete(url).status_code, 404)
        self.assertEqual(self.client.get(reverse("all_inventory")).json(), [])
