from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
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
  details = models.CharField(max_length=200, blank=True, default='')  # optional: edition / model / color / size
  condition = models.CharField(max_length=20, choices=CONDITIONS, default='used')
  target_purchase_price = models.DecimalField(max_digits=10, decimal_places=2)
  expected_resale_price = models.DecimalField(max_digits=10, decimal_places=2)
  quantity = models.PositiveIntegerField(default=1, validators=[MinValueValidator(1), MaxValueValidator(10000)])
  # Where the item was found or bought: a marketplace, website, app or store (link and address are optional)
  source = models.CharField(max_length=100, blank=True, default='')
  source_url = models.URLField(max_length=500, blank=True, default='')
  source_address = models.CharField(max_length=255, blank=True, default='')
  estimated_profit = models.DecimalField(max_digits=12, decimal_places=2, default=0)
  date_researched = models.DateTimeField(auto_now_add=True)

  def save(self, *args, **kwargs):
    # Prices are per unit; estimated profit covers the whole quantity and is always derived server-side
    self.estimated_profit = (self.expected_resale_price - self.target_purchase_price) * self.quantity
    super().save(*args, **kwargs)

  def __str__(self):
    return self.product_name
