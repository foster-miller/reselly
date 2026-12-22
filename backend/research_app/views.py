from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status as s
from rest_framework.authentication import TokenAuthentication
from rest_framework.permissions import IsAuthenticated
from inventory_app.serializers import InventoryItemSerializer
from reselly_proj.listing_query import search_and_order
from .models import SavedResearch
from .serializers import SavedResearchSerializer

ORDERING_FIELDS = [
  'id', 'product_name', 'details', 'category', 'quantity', 'source', 'target_purchase_price',
  'expected_resale_price', 'estimated_profit', 'date_researched'
]


class AllResearch(APIView):
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]

  def get(self, request):
    research = SavedResearch.objects.filter(owner=request.user)
    category = request.query_params.get('category')
    if category:
      research = research.filter(category__iexact=category)
    research, bad = search_and_order(research, request.query_params, ORDERING_FIELDS)
    if bad:
      return bad
    return Response(
      SavedResearchSerializer(research, many=True).data,
      status=s.HTTP_200_OK
    )

  def post(self, request):
    serializer = SavedResearchSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save(owner=request.user)
    return Response(serializer.data, status=s.HTTP_201_CREATED)


class AResearch(APIView):
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]

  def get(self, request, research_id):
    research = get_object_or_404(SavedResearch, id=research_id, owner=request.user)
    return Response(SavedResearchSerializer(research).data, status=s.HTTP_200_OK)

  def put(self, request, research_id):
    return self._update(request, research_id, partial=False)

  def patch(self, request, research_id):
    return self._update(request, research_id, partial=True)

  def _update(self, request, research_id, partial):
    research = get_object_or_404(SavedResearch, id=research_id, owner=request.user)
    serializer = SavedResearchSerializer(research, data=request.data, partial=partial)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data, status=s.HTTP_200_OK)

  def delete(self, request, research_id):
    research = get_object_or_404(SavedResearch, id=research_id, owner=request.user)
    research.delete()
    return Response(status=s.HTTP_204_NO_CONTENT)


class BuyResearch(APIView):
  """'I bought this': move a saved research entry into inventory (the research entry is removed)."""
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]

  def post(self, request, research_id):
    research = get_object_or_404(SavedResearch, id=research_id, owner=request.user)
    body = request.data
    if not hasattr(body, 'get'):  # e.g. a JSON list instead of an object
      return Response({'detail': 'Send a JSON object (or no body).'}, status=s.HTTP_400_BAD_REQUEST)
    serializer = InventoryItemSerializer(data={
      'product_name': research.product_name,
      'category': research.category,
      'details': research.details,
      'quantity': body.get('quantity', research.quantity),
      'purchase_price': body.get('purchase_price', research.target_purchase_price),
      'date_purchased': body.get('date_purchased', timezone.localdate()),
      'source': body.get('source', research.source),
      'source_url': body.get('source_url', research.source_url),
      'source_address': body.get('source_address', research.source_address),
      'status': 'available',
    })
    serializer.is_valid(raise_exception=True)
    with transaction.atomic():
      serializer.save(owner=request.user)
      research.delete()
    return Response(serializer.data, status=s.HTTP_201_CREATED)
