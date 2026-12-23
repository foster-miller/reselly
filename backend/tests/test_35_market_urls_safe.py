"""
User story: As a user, I can click listing links safely. Links from the market providers are only
passed on when they are plain http(s) addresses, so a bad value can never run script in the app.
"""

from django.test import SimpleTestCase
from market_app.services import ebay, soldcomps
from market_app.services.urls import safe_web_url


class Test_market_urls_safe(SimpleTestCase):
  def test_130_only_web_links_pass(self):
    self.assertEqual(safe_web_url("https://www.ebay.com/itm/1"), "https://www.ebay.com/itm/1")
    self.assertEqual(safe_web_url("http://example.com/x"), "http://example.com/x")
    for bad in ("javascript:alert(1)", "data:text/html,x", "//evil.example", "ftp://x", "", None, 5):
      with self.subTest(url=bad):
        self.assertIsNone(safe_web_url(bad))

  def test_131_ebay_and_soldcomps_normalizers_drop_bad_links(self):
    e = ebay._normalize({"title": "t", "price": {"value": "5"}, "itemWebUrl": "javascript:alert(1)", "image": {"imageUrl": "data:x"}})
    self.assertEqual((e["url"], e["image"]), (None, None))
    s = soldcomps._normalize({"title": "t", "soldPrice": "5", "url": "javascript:alert(1)", "thumbnailUrl": "https://img.example/a.jpg"})
    self.assertEqual((s["url"], s["image"]), (None, "https://img.example/a.jpg"))
