"""
User story: As a reseller, I want my research to be private.

Another user cannot get, change or delete my research (404), and never sees it in their list.
"""

from django.urls import reverse
from rest_framework.test import APITestCase
from .helpers import register, auth, RESEARCH


class Test_research_ownership(APITestCase):
    def test_023_other_user_cannot_access(self):
        auth(self.client, register(self.client, "a@a.com"))
        research_id = self.client.post(reverse("all_research"), data=RESEARCH, format="json").json()["id"]
        url = reverse("a_research", args=[research_id])

        auth(self.client, register(self.client, "b@b.com"))
        self.assertEqual(self.client.get(url).status_code, 404)
        self.assertEqual(self.client.patch(url, data={"category": "x"}, format="json").status_code, 404)
        self.assertEqual(self.client.delete(url).status_code, 404)
        self.assertEqual(self.client.get(reverse("all_research")).json(), [])
