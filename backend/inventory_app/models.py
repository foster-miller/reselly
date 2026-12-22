from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class InventoryItem(models.Model):
  STATUSES = [
    ('available', 'Available'),
    ('sold', 'Sold'),
  ]

  owner = models.ForeignKey(
    settings.AUTH_USER_MODEL,
    related_name='inventory',
    on_delete=models.CASCADE
  )
  product_name = models.CharField(max_length=200)
  category = models.CharField(max_length=100)
  details = models.CharField(max_length=200, blank=True, default='')  # optional: edition / model / color / size
  purchase_price = models.DecimalField(max_digits=10, decimal_places=2)
  date_purchased = models.DateField()
  quantity = models.PositiveIntegerField(default=1, validators=[MinValueValidator(1), MaxValueValidator(10000)])
  # Where the item was found or bought: a marketplace, website, app or store (link and address are optional)
  source = models.CharField(max_length=100, blank=True, default='')
  source_url = models.URLField(max_length=500, blank=True, default='')
  source_address = models.CharField(max_length=255, blank=True, default='')
  status = models.CharField(max_length=20, choices=STATUSES, default='available')
  sale_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)

  def __str__(self):
    return self.product_name
