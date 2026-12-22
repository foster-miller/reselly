from django.conf import settings
from django.db import models
from django.utils import timezone


class SearchHistory(models.Model):
  KINDS = [
    ('search', 'Product search'),
    ('upc', 'Barcode lookup'),
  ]

  owner = models.ForeignKey(
    settings.AUTH_USER_MODEL,
    related_name='search_history',
    on_delete=models.CASCADE
  )
  kind = models.CharField(max_length=10, choices=KINDS)
  query = models.CharField(max_length=100)
  title = models.CharField(max_length=255, blank=True, default='')
  searched_at = models.DateTimeField(default=timezone.now)

  class Meta:
    ordering = ['-searched_at', '-id']

  def __str__(self):
    return f"{self.kind}: {self.query}"
