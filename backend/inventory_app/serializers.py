from rest_framework.serializers import ModelSerializer, SerializerMethodField, ValidationError
from reselly_proj.validators import web_url_only
from decimal import Decimal
from market_app.services.profit import calculate_profit
from .models import InventoryItem, InventoryListing


class InventoryListingSerializer(ModelSerializer):
  fee_amount = SerializerMethodField()
  profit_each = SerializerMethodField()
  potential_profit = SerializerMethodField()

  class Meta:
    model = InventoryListing
    fields = [
      'id', 'site', 'price', 'fee_percent', 'shipping', 'url',
      'fee_amount', 'profit_each', 'potential_profit', 'created_at'
    ]
    read_only_fields = ['id', 'fee_amount', 'profit_each', 'potential_profit', 'created_at']

  def _breakdown(self, obj):
    # Same formula as the Market profit estimate: fee is a share of the sale price, then shipping and cost come off
    if not hasattr(obj, '_breakdown_cache'):  # the three fields below share one calculation
      obj._breakdown_cache = calculate_profit(
        obj.item.purchase_price, obj.price, shipping=obj.shipping, fee_rate=Decimal(obj.fee_percent) / 100
      )
    return obj._breakdown_cache

  def get_fee_amount(self, obj):
    return self._breakdown(obj)['fees']

  def get_profit_each(self, obj):
    return self._breakdown(obj)['estimated_profit']

  def get_potential_profit(self, obj):
    # Whole lot: prices are per unit, so profit scales with the item's quantity
    return str((Decimal(self._breakdown(obj)['estimated_profit']) * obj.item.quantity).quantize(Decimal('0.01')))

  def validate_url(self, value):
    return web_url_only(value)


class InventoryItemSerializer(ModelSerializer):
  actual_profit = SerializerMethodField()
  listings = InventoryListingSerializer(many=True, read_only=True)

  class Meta:
    model = InventoryItem
    fields = [
      'id', 'product_name', 'details', 'category', 'quantity', 'purchase_price', 'date_purchased',
      'source', 'source_url', 'source_address', 'status', 'sale_price', 'sold_on', 'actual_profit', 'listings'
    ]
    read_only_fields = ['id', 'actual_profit', 'listings']

  def get_actual_profit(self, obj):
    # (sale - purchase) per unit times quantity; prices are per unit
    if obj.status == 'sold' and obj.sale_price is not None:
      return str((obj.sale_price - obj.purchase_price) * obj.quantity)
    return None

  def validate_purchase_price(self, value):
    if value < 0:
      raise ValidationError('Price cannot be negative.')
    return value

  def validate_sale_price(self, value):
    if value is not None and value < 0:
      raise ValidationError('Price cannot be negative.')
    return value

  def validate(self, data):
    # On partial updates fall back to the stored values
    status = data.get('status', getattr(self.instance, 'status', 'available'))
    sale_price = data.get('sale_price', getattr(self.instance, 'sale_price', None))
    if status == 'sold' and sale_price is None:
      raise ValidationError({'sale_price': 'Sale price is required when status is sold.'})
    if status == 'available':
      # Explicitly sending a price for an unsold item is a client mistake: reject it.
      # Just switching back to available (no price sent) clears the old sale price.
      if data.get('sale_price') is not None:
        raise ValidationError({'sale_price': 'Sale price must be empty when status is available.'})
      data['sale_price'] = None
      data['sold_on'] = ''
    return data

  def validate_source_url(self, value):
    return web_url_only(value)
