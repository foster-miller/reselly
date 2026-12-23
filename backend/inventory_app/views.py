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
from .models import InventoryItem, InventoryListing
from .serializers import InventoryItemSerializer, InventoryListingSerializer

RECENT_LIMIT = 5  # rows shown in the dashboard's recent research and in-stock lists

ORDERING_FIELDS = [
  'id', 'product_name', 'details', 'category', 'quantity', 'source', 'purchase_price', 'date_purchased', 'status', 'sale_price'
]


class AllInventory(APIView):
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]

  def get(self, request):
    items = InventoryItem.objects.filter(owner=request.user).prefetch_related('listings')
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


class AllListings(APIView):
  """Listings of one inventory item (where it is for sale, with that site's fee)."""
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]

  def get(self, request, item_id):
    item = get_object_or_404(InventoryItem, id=item_id, owner=request.user)
    listings = item.listings.filter(owner=request.user)  # via the item, so each listing reuses it (no extra query per row)
    return Response(InventoryListingSerializer(listings, many=True).data, status=s.HTTP_200_OK)

  def post(self, request, item_id):
    item = get_object_or_404(InventoryItem, id=item_id, owner=request.user)
    if item.listings.count() >= InventoryListing.MAX_PER_ITEM:
      return Response(
        {'detail': f'An item can have at most {InventoryListing.MAX_PER_ITEM} listings.'},
        status=s.HTTP_400_BAD_REQUEST
      )
    serializer = InventoryListingSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save(item=item, owner=request.user)
    return Response(serializer.data, status=s.HTTP_201_CREATED)


class AListing(APIView):
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]

  def _get(self, request, item_id, listing_id):
    item = get_object_or_404(InventoryItem, id=item_id, owner=request.user)
    return get_object_or_404(InventoryListing, id=listing_id, item=item, owner=request.user)

  def get(self, request, item_id, listing_id):
    listing = self._get(request, item_id, listing_id)
    return Response(InventoryListingSerializer(listing).data, status=s.HTTP_200_OK)

  def put(self, request, item_id, listing_id):
    return self._update(request, item_id, listing_id, partial=False)

  def patch(self, request, item_id, listing_id):
    return self._update(request, item_id, listing_id, partial=True)

  def _update(self, request, item_id, listing_id, partial):
    listing = self._get(request, item_id, listing_id)
    serializer = InventoryListingSerializer(listing, data=request.data, partial=partial)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data, status=s.HTTP_200_OK)

  def delete(self, request, item_id, listing_id):
    self._get(request, item_id, listing_id).delete()
    return Response(status=s.HTTP_204_NO_CONTENT)


def _money(value):
  return str((value or Decimal('0')).quantize(Decimal('0.01')))


class DashboardSummary(APIView):
  """Totals for the signed-in user only. Prices are per unit, so money totals multiply by quantity
  and item counts are units (3 pairs of earbuds = 3)."""
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]

  def get(self, request):
    money = DecimalField(max_digits=14, decimal_places=2)
    items = InventoryItem.objects.filter(owner=request.user).annotate(
      cost=ExpressionWrapper(F('purchase_price') * F('quantity'), output_field=money),
      income=ExpressionWrapper(F('sale_price') * F('quantity'), output_field=money),
    )
    sold = items.filter(status='sold', sale_price__isnull=False)
    available = items.filter(status='available')
    sold_profits = sold.annotate(profit=ExpressionWrapper(F('income') - F('cost'), output_field=money))

    total_spent = items.aggregate(total=Sum('cost'))['total']
    revenue = sold.aggregate(total=Sum('income'))['total']
    sold_cost = sold.aggregate(total=Sum('cost'))['total']
    realized_profit = (revenue or Decimal('0')) - (sold_cost or Decimal('0'))
    sold_units = sold.aggregate(total=Sum('quantity'))['total'] or 0

    def flip(item):
      if item is None:
        return None
      return {'id': item.id, 'product_name': item.product_name, 'profit': _money(item.profit)}

    return Response({
      'total_spent': _money(total_spent),
      'revenue': _money(revenue),
      'realized_profit': _money(realized_profit),
      'items_sold': sold_units,
      'items_in_stock': available.aggregate(total=Sum('quantity'))['total'] or 0,
      'stock_cost': _money(available.aggregate(total=Sum('cost'))['total']),
      'average_profit': _money(realized_profit / sold_units) if sold_units else None,
      'best_flip': flip(sold_profits.order_by('-profit', 'id').first()),
      'worst_flip': flip(sold_profits.order_by('profit', 'id').first()),
      'research_count': SavedResearch.objects.filter(owner=request.user).count(),
      'recent_research': [
        {
          'id': r.id, 'product_name': r.product_name, 'details': r.details, 'quantity': r.quantity,
          'estimated_profit': str(r.estimated_profit),
        }
        for r in SavedResearch.objects.filter(owner=request.user).order_by('-date_researched', '-id')[:RECENT_LIMIT]
      ],
      'in_stock_items': [
        {
          'id': i.id, 'product_name': i.product_name, 'details': i.details, 'quantity': i.quantity,
          'purchase_price': str(i.purchase_price),
        }
        for i in available.order_by('-date_purchased', '-id')[:RECENT_LIMIT]
      ],
    }, status=s.HTTP_200_OK)
