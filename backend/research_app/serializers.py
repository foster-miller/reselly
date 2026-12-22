from rest_framework.serializers import ModelSerializer, ValidationError
from reselly_proj.validators import web_url_only
from .models import SavedResearch


class SavedResearchSerializer(ModelSerializer):
  class Meta:
    model = SavedResearch
    fields = [
      'id', 'product_name', 'details', 'category', 'condition', 'quantity', 'target_purchase_price',
      'expected_resale_price', 'estimated_profit', 'source', 'source_url', 'source_address',
      'date_researched'
    ]
    read_only_fields = ['id', 'estimated_profit', 'date_researched']

  def validate_target_purchase_price(self, value):
    if value < 0:
      raise ValidationError('Price cannot be negative.')
    return value

  def validate_expected_resale_price(self, value):
    if value < 0:
      raise ValidationError('Price cannot be negative.')
    return value

  def validate_source_url(self, value):
    return web_url_only(value)
