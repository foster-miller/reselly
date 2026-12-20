from django.conf import settings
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
  purchase_price = models.DecimalField(max_digits=10, decimal_places=2)
  date_purchased = models.DateField()
  status = models.CharField(max_length=20, choices=STATUSES, default='available')
  sale_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)

  def __str__(self):
    return self.product_name
