from decimal import Decimal
from django.db.models import ExpressionWrapper, F, DecimalField, Sum
from django.shortcuts import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status as s
from rest_framework.authentication import TokenAuthentication
from rest_framework.permissions import IsAuthenticated
from reselly_proj.listing_query import search_and_order
from research_app.models import SavedResearch
from .models import InventoryItem
from .serializers import InventoryItemSerializer

ORDERING_FIELDS = [
  'id', 'product_name', 'category', 'purchase_price', 'date_purchased', 'status', 'sale_price'
]


class AllInventory(APIView):
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]

  def get(self, request):
    items = InventoryItem.objects.filter(owner=request.user)
    item_status = request.query_params.get('status')
    if item_status:
      items = items.filter(status__iexact=item_status)
    category = request.query_params.get('category')
    if category:
      items = items.filter(category__iexact=category)
    items, bad = search_and_order(items, request.query_params, ORDERING_FIELDS)
    if bad:
      return bad
    return Response(
      InventoryItemSerializer(items, many=True).data,
      status=s.HTTP_200_OK
    )

  def post(self, request):
    serializer = InventoryItemSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save(owner=request.user)
    return Response(serializer.data, status=s.HTTP_201_CREATED)


class AnInventoryItem(APIView):
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]

  def get(self, request, item_id):
    item = get_object_or_404(InventoryItem, id=item_id, owner=request.user)
    return Response(InventoryItemSerializer(item).data, status=s.HTTP_200_OK)

  def put(self, request, item_id):
    return self._update(request, item_id, partial=False)

  def patch(self, request, item_id):
    return self._update(request, item_id, partial=True)

  def _update(self, request, item_id, partial):
    item = get_object_or_404(InventoryItem, id=item_id, owner=request.user)
    serializer = InventoryItemSerializer(item, data=request.data, partial=partial)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data, status=s.HTTP_200_OK)

  def delete(self, request, item_id):
    item = get_object_or_404(InventoryItem, id=item_id, owner=request.user)
    item.delete()
    return Response(status=s.HTTP_204_NO_CONTENT)


def _money(value):
  return str((value or Decimal('0')).quantize(Decimal('0.01')))


class DashboardSummary(APIView):
  """Totals for the signed-in user only: spending, revenue, realized profit, stock and best/worst flips."""
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]

  def get(self, request):
    items = InventoryItem.objects.filter(owner=request.user)
    sold = items.filter(status='sold', sale_price__isnull=False)
    available = items.filter(status='available')
    profit = ExpressionWrapper(F('sale_price') - F('purchase_price'), output_field=DecimalField(max_digits=12, decimal_places=2))
    sold_profits = sold.annotate(profit=profit)

    total_spent = items.aggregate(total=Sum('purchase_price'))['total']
    revenue = sold.aggregate(total=Sum('sale_price'))['total']
    sold_cost = sold.aggregate(total=Sum('purchase_price'))['total']
    realized_profit = (revenue or Decimal('0')) - (sold_cost or Decimal('0'))
    sold_count = sold.count()

    def flip(item):
      if item is None:
        return None
      return {'id': item.id, 'product_name': item.product_name, 'profit': _money(item.profit)}

    return Response({
      'total_spent': _money(total_spent),
      'revenue': _money(revenue),
      'realized_profit': _money(realized_profit),
      'items_sold': sold_count,
      'items_in_stock': available.count(),
      'stock_cost': _money(available.aggregate(total=Sum('purchase_price'))['total']),
      'average_profit': _money(realized_profit / sold_count) if sold_count else None,
      'best_flip': flip(sold_profits.order_by('-profit', 'id').first()),
      'worst_flip': flip(sold_profits.order_by('profit', 'id').first()),
      'research_count': SavedResearch.objects.filter(owner=request.user).count(),
    }, status=s.HTTP_200_OK)
