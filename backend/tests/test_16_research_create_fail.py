"""
User story: As the system, I reject bad or unauthenticated research requests.

POST without a token returns 401. POST with a negative price or a missing field returns 400.
"""

from django.urls import reverse
from rest_framework.test import APITestCase
from .helpers import register, auth, RESEARCH


class Test_research_create_fail(APITestCase):
    def test_016_no_token(self):
        self.assertEqual(self.client.post(reverse("all_research"), data=RESEARCH, format="json").status_code, 401)
        self.assertEqual(self.client.get(reverse("all_research")).status_code, 401)

    def test_017_bad_data(self):
        auth(self.client, register(self.client))
        negative = dict(RESEARCH, target_purchase_price="-5")
        missing = {k: v for k, v in RESEARCH.items() if k != "product_name"}
        self.assertEqual(self.client.post(reverse("all_research"), data=negative, format="json").status_code, 400)
        self.assertEqual(self.client.post(reverse("all_research"), data=missing, format="json").status_code, 400)
