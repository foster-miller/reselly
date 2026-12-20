from rest_framework.serializers import ModelSerializer, ValidationError
from .models import SavedResearch


class SavedResearchSerializer(ModelSerializer):
  class Meta:
    model = SavedResearch
    fields = [
      'id', 'product_name', 'category', 'condition', 'target_purchase_price',
      'expected_resale_price', 'estimated_profit', 'date_researched'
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
