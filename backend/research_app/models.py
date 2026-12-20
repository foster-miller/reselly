from django.conf import settings
from django.db import models


class SavedResearch(models.Model):
  CONDITIONS = [
    ('new', 'New'),
    ('like_new', 'Like New'),
    ('used', 'Used'),
    ('for_parts', 'For Parts'),
  ]

  owner = models.ForeignKey(
    settings.AUTH_USER_MODEL,
    related_name='research',
    on_delete=models.CASCADE
  )
  product_name = models.CharField(max_length=200)
  category = models.CharField(max_length=100)
  condition = models.CharField(max_length=20, choices=CONDITIONS, default='used')
  target_purchase_price = models.DecimalField(max_digits=10, decimal_places=2)
  expected_resale_price = models.DecimalField(max_digits=10, decimal_places=2)
  estimated_profit = models.DecimalField(max_digits=10, decimal_places=2, default=0)
  date_researched = models.DateTimeField(auto_now_add=True)

  def save(self, *args, **kwargs):
    # Estimated profit is always derived server-side (fees/shipping come from market_app's profit calculator later)
    self.estimated_profit = self.expected_resale_price - self.target_purchase_price
    super().save(*args, **kwargs)

  def __str__(self):
    return self.product_name
